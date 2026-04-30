-- Decommission beta waitlist in favor of direct signup flow.
-- Keep this idempotent so environments without the table continue normally.

DO $$
BEGIN
  IF to_regclass('public.beta_interests') IS NOT NULL THEN
    EXECUTE 'DROP TRIGGER IF EXISTS update_beta_interests_updated_at ON public.beta_interests';
  END IF;
END $$;

DROP TABLE IF EXISTS public.beta_interests;
