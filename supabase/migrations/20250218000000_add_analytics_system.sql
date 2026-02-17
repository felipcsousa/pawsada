-- Tabela de eventos de analytics para PLG (Product-Led Growth)
-- Inclui: Funnel de conversão, Product Analytics, Health Metrics, Feedback

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Identificação do evento
  event_name TEXT NOT NULL,
  event_version INTEGER DEFAULT 1,
  
  -- Contexto do usuário
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  hotel_id UUID REFERENCES hotels(id) ON DELETE SET NULL,
  session_id TEXT,
  
  -- Dados do evento (JSONB flexível)
  properties JSONB DEFAULT '{}'::jsonb,
  
  -- Contexto técnico
  path TEXT,
  referrer TEXT,
  user_agent TEXT,
  ip_hash TEXT, -- Hash do IP para privacidade
  
  -- Timestamp
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Para deduplicação (client-generated ID)
  client_event_id TEXT
);

-- Índices para performance das queries comuns
CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_hotel_id ON analytics_events(hotel_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created ON analytics_events(event_name, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_created ON analytics_events(user_id, created_at);

-- Índice para deduplicação
CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_events_client_id 
  ON analytics_events(client_event_id) 
  WHERE client_event_id IS NOT NULL;

-- Índice GIN para queries em properties JSONB
CREATE INDEX IF NOT EXISTS idx_analytics_events_properties ON analytics_events USING GIN(properties);

-- Tabela de sessões (para DAU/MAU e tracking de sessões)
CREATE TABLE IF NOT EXISTS analytics_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  hotel_id UUID REFERENCES hotels(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  page_views INTEGER DEFAULT 0,
  device_info JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_user_id ON analytics_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started_at ON analytics_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_hotel_id ON analytics_sessions(hotel_id);

-- Tabela de feedback NPS
CREATE TABLE IF NOT EXISTS analytics_nps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  hotel_id UUID REFERENCES hotels(id) ON DELETE SET NULL,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 5),
  feedback TEXT,
  context TEXT, -- 'after_first_reservation', 'after_7_days', etc.
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_nps_user_id ON analytics_nps(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_nps_hotel_id ON analytics_nps(hotel_id);
CREATE INDEX IF NOT EXISTS idx_analytics_nps_created_at ON analytics_nps(created_at);

-- View materializada para métricas diárias (otimização)
CREATE MATERIALIZED VIEW IF NOT EXISTS analytics_daily_metrics AS
SELECT 
  DATE(created_at) as date,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'signup_completed') as signups,
  COUNT(DISTINCT user_id) FILTER (WHERE event_name = 'session_started') as daily_active_users,
  COUNT(DISTINCT session_id) as sessions,
  COUNT(*) FILTER (WHERE event_name = 'page_view') as page_views,
  COUNT(*) FILTER (WHERE event_name = 'feature_used') as feature_uses,
  COUNT(*) FILTER (WHERE event_name = 'error_occurred') as errors
FROM analytics_events
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY DATE(created_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_daily_metrics_date ON analytics_daily_metrics(date);

-- Função para refresh da view materializada (pode ser chamada por cron)
CREATE OR REPLACE FUNCTION refresh_analytics_daily_metrics()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY analytics_daily_metrics;
END;
$$;

-- Função para calcular funnel de conversão
CREATE OR REPLACE FUNCTION get_conversion_funnel(
  start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
  end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  step_name TEXT,
  unique_users BIGINT,
  conversion_rate NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH funnel_steps AS (
    SELECT '1_signup_started' as step, COUNT(DISTINCT user_id) as users
    FROM analytics_events 
    WHERE event_name = 'signup_started' 
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '2_signup_completed', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'signup_completed'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '3_onboarding_step_1', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'onboarding_step_1'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '4_onboarding_step_2', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'onboarding_step_2'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '5_onboarding_step_3', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'onboarding_step_3'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '6_onboarding_step_4', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'onboarding_step_4'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '7_first_pet_created', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'first_pet_created'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '8_first_reservation_created', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'first_reservation_created'
    AND DATE(created_at) BETWEEN start_date AND end_date
    UNION ALL
    SELECT '9_first_payment_received', COUNT(DISTINCT user_id)
    FROM analytics_events 
    WHERE event_name = 'first_payment_received'
    AND DATE(created_at) BETWEEN start_date AND end_date
  )
  SELECT 
    fs.step as step_name,
    fs.users as unique_users,
    CASE 
      WHEN LAG(fs.users) OVER (ORDER BY fs.step) IS NULL OR LAG(fs.users) OVER (ORDER BY fs.step) = 0 
      THEN 100.0
      ELSE ROUND((fs.users::NUMERIC / LAG(fs.users) OVER (ORDER BY fs.step)) * 100, 2)
    END as conversion_rate
  FROM funnel_steps fs
  ORDER BY fs.step;
END;
$$;

-- Função para calcular DAU/MAU
CREATE OR REPLACE FUNCTION get_dau_mau(
  target_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  dau BIGINT,
  mau BIGINT,
  dau_mau_ratio NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  WITH dau_calc AS (
    SELECT COUNT(DISTINCT user_id) as active_users
    FROM analytics_events
    WHERE DATE(created_at) = target_date
    AND user_id IS NOT NULL
  ),
  mau_calc AS (
    SELECT COUNT(DISTINCT user_id) as active_users
    FROM analytics_events
    WHERE DATE(created_at) BETWEEN target_date - INTERVAL '29 days' AND target_date
    AND user_id IS NOT NULL
  )
  SELECT 
    d.active_users as dau,
    m.active_users as mau,
    CASE 
      WHEN m.active_users = 0 THEN 0
      ELSE ROUND((d.active_users::NUMERIC / m.active_users) * 100, 2)
    END as dau_mau_ratio
  FROM dau_calc d, mau_calc m;
END;
$$;

-- Política RLS: Usuários autenticados podem inserir seus próprios eventos
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own events"
  ON analytics_events
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

-- Política RLS para NPS
ALTER TABLE analytics_nps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own NPS"
  ON analytics_nps
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Política de leitura apenas para admins (usando função is_admin se existir, ou hotel_id match)
CREATE POLICY "Users can read own analytics"
  ON analytics_events
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR hotel_id IN (
    SELECT id FROM hotels WHERE owner_id = auth.uid()
  ));

CREATE POLICY "Users can read own NPS"
  ON analytics_nps
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR hotel_id IN (
    SELECT id FROM hotels WHERE owner_id = auth.uid()
  ));
