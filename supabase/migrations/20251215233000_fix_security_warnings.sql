-- Security hardening migration
-- Fixes: search_path on SECURITY DEFINER functions, function execute permissions,
-- RLS on tutor/pet tables, storage policies, beta_interests policies, legacy config cleanup

BEGIN;

-- ============================================================
-- Fix 2: SECURITY DEFINER without search_path on cancel_expired_holds()
-- ============================================================
CREATE OR REPLACE FUNCTION cancel_expired_holds()
RETURNS TABLE (
  cancelled_count INT,
  cancelled_ids UUID[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ids UUID[];
  v_count INT;
BEGIN
  WITH expired AS (
    UPDATE public.hotel_reservations
    SET 
      status = 'cancelled',
      updated_at = NOW(),
      last_status_changed_at = NOW(),
      last_status_note = 'Cancelado automaticamente: tempo de espera expirado.',
      last_status_actor = 'Sistema'
    WHERE 
      status = 'pending_owner_confirmation'
      AND hold_expires_at IS NOT NULL
      AND hold_expires_at < NOW()
    RETURNING id
  )
  SELECT array_agg(id), count(*)::INT
  INTO v_ids, v_count
  FROM expired;

  IF v_ids IS NOT NULL THEN
    INSERT INTO public.hotel_reservation_events (
      reservation_id,
      hotel_id,
      status,
      note,
      actor_name
    )
    SELECT 
      r.id,
      r.hotel_id,
      'cancelled',
      'Cancelado automaticamente: tempo de espera expirado.',
      'Sistema'
    FROM public.hotel_reservations r
    WHERE r.id = ANY(v_ids);
  END IF;

  RETURN QUERY SELECT COALESCE(v_count, 0), COALESCE(v_ids, ARRAY[]::UUID[]);
END;
$$;

-- ============================================================
-- Fix 5: SECURITY DEFINER without search_path on is_hotel_owner()
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_hotel_owner(hotel_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.hotels h
    WHERE h.id = hotel_id AND h.owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================================
-- Fix 3: Revoke overly broad EXECUTE from PUBLIC, grant only needed roles
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_support_tickets_updated_at() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_new_ticket() FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION public.is_hotel_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_hotel_owner(uuid) TO anon, authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.cancel_expired_holds() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_expired_holds() TO service_role;

REVOKE EXECUTE ON FUNCTION public.get_hotel_availability(uuid, date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_hotel_availability(uuid, date, date) TO anon, authenticated, service_role;

-- ============================================================
-- Fix 6: Broad read access to beta leads — restrict to service_role
-- ============================================================
DROP POLICY IF EXISTS "Allow authenticated read" ON public.beta_interests;
CREATE POLICY "Service role can read beta interests"
  ON public.beta_interests
  FOR SELECT
  TO service_role
  USING (true);

-- ============================================================
-- Fix 10: Anonymous insert WITH CHECK (true) — validate status
-- ============================================================
DROP POLICY IF EXISTS "Allow anonymous insert" ON public.beta_interests;
CREATE POLICY "Allow public beta interest insert"
  ON public.beta_interests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending');

-- ============================================================
-- Fix 4: Overly permissive storage write/update policies
-- ============================================================
DROP POLICY IF EXISTS "Authenticated upload hotel covers" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update hotel covers" ON storage.objects;

CREATE POLICY "Authenticated upload hotel covers"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'hotel-covers'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated update hotel covers"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'hotel-covers'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'hotel-covers'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- Fix 1: Missing RLS on tutor/pet tables
-- ============================================================
ALTER TABLE public.hotel_tutors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_pet_tutors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_reservation_pets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Hotel owners manage tutors"
  ON public.hotel_tutors FOR ALL TO authenticated
  USING (public.is_hotel_owner(hotel_id))
  WITH CHECK (public.is_hotel_owner(hotel_id));

CREATE POLICY "Hotel owners manage pets"
  ON public.hotel_pets FOR ALL TO authenticated
  USING (public.is_hotel_owner(hotel_id))
  WITH CHECK (public.is_hotel_owner(hotel_id));

CREATE POLICY "Hotel owners manage pet tutors"
  ON public.hotel_pet_tutors FOR ALL TO authenticated
  USING (
    public.is_hotel_owner(hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_pets p WHERE p.id = hotel_pet_tutors.pet_id AND p.hotel_id = hotel_pet_tutors.hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_tutors t WHERE t.id = hotel_pet_tutors.tutor_id AND t.hotel_id = hotel_pet_tutors.hotel_id)
  )
  WITH CHECK (
    public.is_hotel_owner(hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_pets p WHERE p.id = hotel_pet_tutors.pet_id AND p.hotel_id = hotel_pet_tutors.hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_tutors t WHERE t.id = hotel_pet_tutors.tutor_id AND t.hotel_id = hotel_pet_tutors.hotel_id)
  );

CREATE POLICY "Hotel owners manage reservation pets"
  ON public.hotel_reservation_pets FOR ALL TO authenticated
  USING (
    public.is_hotel_owner(hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_reservations r WHERE r.id = hotel_reservation_pets.reservation_id AND r.hotel_id = hotel_reservation_pets.hotel_id)
    AND (pet_id IS NULL OR EXISTS (SELECT 1 FROM public.hotel_pets p WHERE p.id = hotel_reservation_pets.pet_id AND p.hotel_id = hotel_reservation_pets.hotel_id))
  )
  WITH CHECK (
    public.is_hotel_owner(hotel_id)
    AND EXISTS (SELECT 1 FROM public.hotel_reservations r WHERE r.id = hotel_reservation_pets.reservation_id AND r.hotel_id = hotel_reservation_pets.hotel_id)
    AND (pet_id IS NULL OR EXISTS (SELECT 1 FROM public.hotel_pets p WHERE p.id = hotel_reservation_pets.pet_id AND p.hotel_id = hotel_reservation_pets.hotel_id))
  );

-- ============================================================
-- Fix 9: Legacy DB config cleanup
-- ============================================================
ALTER DATABASE postgres RESET "supabase.service_role_key";
ALTER DATABASE postgres RESET "supabase.functions_url";

COMMIT;
