-- Phase 1.3: Configure pg_cron to schedule expired hold cleanup
-- This migration sets up a cron job that calls the Edge Function every hour
-- to automatically cancel reservations with expired holds

-- Enable pg_cron and pg_net extensions if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule the cleanup to run every hour at minute 0
-- This calls the Supabase Edge Function that cancels expired holds
-- Note: Replace with your actual project URL and service role key before deploying
SELECT cron.schedule(
  'cleanup-expired-holds-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://feuqspaxavuewpdpwvmi.supabase.co/functions/v1/cleanup-expired-holds',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || current_setting('supabase.service_role_key', true),
      'Content-Type', 'application/json'
    ),
    timeout_milliseconds := 30000
  )
  $$
);

-- Note: After applying this migration, configure the service role key:
-- 1. Go to Supabase Dashboard > Project Settings > Database
-- 2. Add a new config: key = "supabase.service_role_key", value = your actual service role key
-- OR configure the cron job manually through Dashboard > Database > Extensions > pg_cron
