-- Remove internal analytics schema, now handled by PostHog

DROP POLICY IF EXISTS "Users can read own sessions" ON analytics_sessions;
DROP POLICY IF EXISTS "Users can insert own sessions" ON analytics_sessions;
DROP POLICY IF EXISTS "Users can insert own events" ON analytics_events;

DROP FUNCTION IF EXISTS public.get_hotel_conversion_funnel(UUID, DATE, DATE);
DROP FUNCTION IF EXISTS public.get_hotel_dau_mau(UUID, DATE);
DROP FUNCTION IF EXISTS public.get_hotel_daily_metrics(UUID, INTEGER);
DROP FUNCTION IF EXISTS public.get_hotel_nps_stats(UUID);
DROP FUNCTION IF EXISTS public.get_hotel_feature_usage(UUID, INTEGER);
DROP FUNCTION IF EXISTS public.get_conversion_funnel(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.get_dau_mau(TEXT);
DROP FUNCTION IF EXISTS public.refresh_analytics_daily_metrics();

DROP MATERIALIZED VIEW IF EXISTS public.analytics_daily_metrics;

DROP TABLE IF EXISTS public.analytics_nps;
DROP TABLE IF EXISTS public.analytics_events;
DROP TABLE IF EXISTS public.analytics_sessions;
