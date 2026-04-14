-- Harden admin analytics: enable RLS on sessions, create hotel-scoped functions,
-- tighten insert policies.

-- 1. Enable RLS on analytics_sessions
ALTER TABLE analytics_sessions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'analytics_sessions' AND policyname = 'Users can read own sessions'
  ) THEN
    CREATE POLICY "Users can read own sessions"
      ON analytics_sessions
      FOR SELECT
      TO authenticated
      USING (
        user_id = auth.uid()
        OR hotel_id IN (SELECT id FROM hotels WHERE owner_id = auth.uid())
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'analytics_sessions' AND policyname = 'Users can insert own sessions'
  ) THEN
    CREATE POLICY "Users can insert own sessions"
      ON analytics_sessions
      FOR INSERT
      TO authenticated
      WITH CHECK (
        user_id = auth.uid()
        AND (
          hotel_id IS NULL
          OR hotel_id IN (SELECT id FROM hotels WHERE owner_id = auth.uid())
        )
      );
  END IF;
END;
$$;

-- 2. Tighten analytics_events insert policy (disallow arbitrary hotel_id)
DROP POLICY IF EXISTS "Users can insert own events" ON analytics_events;

CREATE POLICY "Users can insert own events"
  ON analytics_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (
      hotel_id IS NULL
      OR hotel_id IN (SELECT id FROM hotels WHERE owner_id = auth.uid())
    )
  );

-- 3. Hotel-scoped conversion funnel
CREATE OR REPLACE FUNCTION get_hotel_conversion_funnel(
  p_hotel_id UUID,
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  step_name TEXT,
  unique_users BIGINT,
  conversion_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_hotel_owner(p_hotel_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH funnel_steps AS (
    SELECT '1_signup_started' AS step, COUNT(DISTINCT user_id) AS users
    FROM analytics_events
    WHERE event_name = 'signup_started'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '2_signup_completed', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'signup_completed'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '3_onboarding_step_1', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'onboarding_step_1'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '4_onboarding_step_2', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'onboarding_step_2'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '5_onboarding_step_3', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'onboarding_step_3'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '6_onboarding_step_4', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'onboarding_step_4'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '7_first_pet_created', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'first_pet_created'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '8_first_reservation_created', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'first_reservation_created'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '9_first_payment_received', COUNT(DISTINCT user_id)
    FROM analytics_events
    WHERE event_name = 'first_payment_received'
      AND hotel_id = p_hotel_id
      AND DATE(created_at) BETWEEN start_date AND end_date
  )
  SELECT
    fs.step AS step_name,
    fs.users AS unique_users,
    CASE
      WHEN LAG(fs.users) OVER (ORDER BY fs.step) IS NULL
        OR LAG(fs.users) OVER (ORDER BY fs.step) = 0
      THEN 100.0
      ELSE ROUND((fs.users::NUMERIC / LAG(fs.users) OVER (ORDER BY fs.step)) * 100, 2)
    END AS conversion_rate
  FROM funnel_steps fs
  ORDER BY fs.step;
END;
$$;

-- 4. Hotel-scoped DAU/MAU
CREATE OR REPLACE FUNCTION get_hotel_dau_mau(
  p_hotel_id UUID,
  target_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  dau BIGINT,
  mau BIGINT,
  dau_mau_ratio NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_hotel_owner(p_hotel_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH dau_calc AS (
    SELECT COUNT(DISTINCT user_id) AS active_users
    FROM analytics_events
    WHERE DATE(created_at) = target_date
      AND user_id IS NOT NULL
      AND hotel_id = p_hotel_id
  ),
  mau_calc AS (
    SELECT COUNT(DISTINCT user_id) AS active_users
    FROM analytics_events
    WHERE DATE(created_at) BETWEEN target_date - INTERVAL '29 days' AND target_date
      AND user_id IS NOT NULL
      AND hotel_id = p_hotel_id
  )
  SELECT
    d.active_users AS dau,
    m.active_users AS mau,
    CASE
      WHEN m.active_users = 0 THEN 0
      ELSE ROUND((d.active_users::NUMERIC / m.active_users) * 100, 2)
    END AS dau_mau_ratio
  FROM dau_calc d, mau_calc m;
END;
$$;

-- 5. Hotel-scoped daily metrics
CREATE OR REPLACE FUNCTION get_hotel_daily_metrics(
  p_hotel_id UUID,
  days_back INTEGER DEFAULT 30
)
RETURNS TABLE (
  date DATE,
  signups BIGINT,
  daily_active_users BIGINT,
  sessions BIGINT,
  page_views BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_hotel_owner(p_hotel_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    DATE(ae.created_at) AS date,
    COUNT(DISTINCT ae.user_id) FILTER (WHERE ae.event_name = 'signup_completed') AS signups,
    COUNT(DISTINCT ae.user_id) FILTER (WHERE ae.event_name = 'session_started') AS daily_active_users,
    COUNT(DISTINCT ae.session_id) AS sessions,
    COUNT(*) FILTER (WHERE ae.event_name = 'page_view') AS page_views
  FROM analytics_events ae
  WHERE ae.created_at >= CURRENT_DATE - (days_back || ' days')::INTERVAL
    AND ae.hotel_id = p_hotel_id
  GROUP BY DATE(ae.created_at)
  ORDER BY DATE(ae.created_at) ASC;
END;
$$;

-- 6. Hotel-scoped NPS stats
CREATE OR REPLACE FUNCTION get_hotel_nps_stats(
  p_hotel_id UUID
)
RETURNS TABLE (
  avg_score NUMERIC,
  total_responses BIGINT,
  promoters BIGINT,
  detractors BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_hotel_owner(p_hotel_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    ROUND(AVG(an.score)::NUMERIC, 1) AS avg_score,
    COUNT(*) AS total_responses,
    COUNT(*) FILTER (WHERE an.score >= 4) AS promoters,
    COUNT(*) FILTER (WHERE an.score <= 2) AS detractors
  FROM analytics_nps an
  WHERE an.hotel_id = p_hotel_id;
END;
$$;

-- 7. Hotel-scoped feature usage
CREATE OR REPLACE FUNCTION get_hotel_feature_usage(
  p_hotel_id UUID,
  days_back INTEGER DEFAULT 30
)
RETURNS TABLE (
  feature_name TEXT,
  count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_hotel_owner(p_hotel_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(ae.properties->>'feature_name', 'unknown') AS feature_name,
    COUNT(*) AS count
  FROM analytics_events ae
  WHERE ae.event_name = 'feature_used'
    AND ae.hotel_id = p_hotel_id
    AND ae.created_at >= CURRENT_DATE - (days_back || ' days')::INTERVAL
  GROUP BY ae.properties->>'feature_name'
  ORDER BY count DESC
  LIMIT 10;
END;
$$;
