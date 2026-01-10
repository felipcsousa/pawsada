-- Phase 1.3: Configure pg_cron to schedule expired hold cleanup
-- This migration sets up a cron job that calls the Edge Function every hour
-- to automatically cancel reservations with expired holds

-- Enable pg_cron and pg_net extensions if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule the cleanup to run every hour at minute 0
-- This calls the Supabase Edge Function that cancels expired holds
-- The job is skipped when required settings are not configured
DO $$
DECLARE
  service_role_key text := current_setting('supabase.service_role_key', true);
  functions_url text := current_setting('supabase.functions_url', true);
BEGIN
  IF service_role_key IS NULL OR service_role_key = ''
     OR functions_url IS NULL OR functions_url = '' THEN
    RAISE NOTICE 'Skipping cleanup-expired-holds-hourly: missing supabase.service_role_key or supabase.functions_url.';
  ELSE
    PERFORM cron.schedule(
      'cleanup-expired-holds-hourly',
      '0 * * * *',
      format($cron$
        SELECT net.http_post(
          url := %L,
          headers := jsonb_build_object(
            'Authorization', %L,
            'Content-Type', 'application/json'
          ),
          timeout_milliseconds := 30000
        )
      $cron$,
      functions_url || '/functions/v1/cleanup-expired-holds',
      'Bearer ' || service_role_key)
    );
  END IF;
END
$$;

-- Note: After applying this migration, configure the settings:
-- 1. Go to Supabase Dashboard > Project Settings > Database
-- 2. Add a new config: key = "supabase.service_role_key", value = your actual service role key
-- 3. Add a new config: key = "supabase.functions_url", value = your project URL (ex: https://xyz.supabase.co)
-- OR configure the cron job manually through Dashboard > Database > Extensions > pg_cron
