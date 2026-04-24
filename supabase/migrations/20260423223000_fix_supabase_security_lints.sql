-- Follow-up security lint fixes
-- Addresses remaining Supabase security/lint findings:
--   1. View hotel_wing_availability missing security_invoker = true
--   2. Function handle_updated_at() missing search_path (live-DB only)
--   3. Broad SELECT policies on hotel-covers storage bucket
--
-- NOT addressed via migration:
--   pg_net extension_in_public warning: pg_net is non-relocatable
--   (relocatable = false). ALTER EXTENSION SET SCHEMA is not safe.
--   Accept or suppress that lint finding in the Supabase dashboard.

BEGIN;

-- ============================================================
-- Fix 1: Set security_invoker on hotel_wing_availability view
-- ============================================================
ALTER VIEW public.hotel_wing_availability SET (security_invoker = true);

-- ============================================================
-- Fix 2: Harden search_path on handle_updated_at() variants
--         without assuming their exact signature or body.
--
--   Loops over every function named handle_updated_at in the public
--   schema that returns trigger, and sets search_path via ALTER
--   FUNCTION so the original body and argument signature are
--   preserved.  If no such function exists the loop is a no-op.
-- ============================================================
DO $$
DECLARE
  func_oid oid;
  func_sig regprocedure;
BEGIN
  FOR func_oid IN
    SELECT p.oid
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'handle_updated_at'
      AND p.prorettype = 'trigger'::regtype
  LOOP
    func_sig := func_oid::regprocedure;
    EXECUTE format(
      'ALTER FUNCTION %s SET search_path = pg_catalog, public',
      func_sig
    );
  END LOOP;
END;
$$;

-- ============================================================
-- Fix 3: Replace broad SELECT policies on hotel-covers bucket
--   with an owner-scoped policy.
--
--   The app uses upload(..., { upsert: true }) which requires
--   SELECT to check object existence before UPDATE.  The new
--   policy is scoped to the user's own folder (matching INSERT
--   and UPDATE policies from 20251215233000).
-- ============================================================

DROP POLICY IF EXISTS "Public read hotel covers" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read for hotel covers" ON storage.objects;

CREATE POLICY "Authenticated read own hotel covers"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'hotel-covers'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

COMMIT;
