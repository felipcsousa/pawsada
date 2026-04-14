-- Reschedule cleanup-expired-holds-hourly with Bearer auth using EDGE_INTERNAL_FUNCTION_SECRET.
-- The secret must be stored in Supabase Vault before applying this migration:
--   SELECT vault.create_secret('your-secret-value', 'EDGE_INTERNAL_FUNCTION_SECRET');

DO $$
DECLARE
  job_exists boolean;
  secret_value text;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'cleanup-expired-holds-hourly'
  ) INTO job_exists;

  IF job_exists THEN
    PERFORM cron.unschedule('cleanup-expired-holds-hourly');
  END IF;

  secret_value := vault.decrypt_secret('EDGE_INTERNAL_FUNCTION_SECRET');

  PERFORM cron.schedule(
    'cleanup-expired-holds-hourly',
    '0 * * * *',
    'SELECT net.http_post(url=>''https://feuqspaxavuewpdpwvmi.supabase.co/functions/v1/cleanup-expired-holds'',headers=>''{"Authorization": "Bearer ' || secret_value || '", "Content-Type": "application/json"}'')'
  );
END;
$$;
