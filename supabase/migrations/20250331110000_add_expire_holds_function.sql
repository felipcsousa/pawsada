-- LOOP-02: Auto-cancel expired reservation holds
-- This function should be called via a scheduled cron job (e.g., Supabase pg_cron or Edge Function)
-- Cancels reservations where hold_expires_at has passed and status is still pending

CREATE OR REPLACE FUNCTION cancel_expired_holds()
RETURNS TABLE (
  cancelled_count INT,
  cancelled_ids UUID[]
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ids UUID[];
  v_count INT;
BEGIN
  -- Find and update expired holds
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

  -- Insert events for each cancelled reservation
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

-- Grant execute permission to service role
GRANT EXECUTE ON FUNCTION cancel_expired_holds() TO service_role;

-- Add comment for documentation
COMMENT ON FUNCTION cancel_expired_holds() IS 
  'Automatically cancels reservations with expired holds. Call via pg_cron or scheduled Edge Function.';
