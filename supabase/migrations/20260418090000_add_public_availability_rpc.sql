-- RPC for safe public availability: returns only non-sensitive reservation data
-- for published hotels with active wings, without exposing tutor PII.
-- SECURITY DEFINER bypasses RLS so it works with anon key (static client).

BEGIN;

CREATE OR REPLACE FUNCTION public.get_hotel_availability(
  p_hotel_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS TABLE (
  wing_id         UUID,
  check_in_date   DATE,
  check_out_date  DATE,
  pet_count       INTEGER,
  status          TEXT,
  hold_expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    r.wing_id,
    r.check_in_date,
    r.check_out_date,
    r.pet_count,
    r.status::TEXT,
    r.hold_expires_at
  FROM public.hotel_reservations r
  INNER JOIN public.hotel_wings w ON w.id = r.wing_id
  INNER JOIN public.hotels h ON h.id = r.hotel_id
  WHERE r.hotel_id   = p_hotel_id
    AND h.is_published IS TRUE
    AND w.is_active   IS TRUE
    AND r.status IN ('pending_owner_confirmation', 'owner_contacted', 'confirmed')
    AND r.check_out_date >= p_start_date
    AND r.check_in_date  <= p_end_date;
END;
$$;

COMMENT ON FUNCTION public.get_hotel_availability IS
  'Returns non-sensitive reservation snapshots for published hotels. '
  'Exposes only wing_id, dates, pet_count, status, and hold expiry — no tutor data.';

COMMIT;
