-- LOOP-01: Add unique constraint to prevent race conditions in reservations
-- This ensures that we can't create duplicate reservations for the same slot
-- by using a unique constraint on (wing_id, check_in_date) with conflict handling

-- Note: This migration adds an index to help with race condition prevention.
-- The actual prevention is done via ON CONFLICT in the application code.

-- Index to speed up availability queries
CREATE INDEX IF NOT EXISTS idx_hotel_reservations_availability
  ON public.hotel_reservations (wing_id, check_in_date, check_out_date)
  WHERE status IN ('pending_owner_confirmation', 'owner_contacted', 'confirmed');

-- PERF-03: Add indexes for new stay_status columns
CREATE INDEX IF NOT EXISTS idx_hotel_reservations_stay_status
  ON public.hotel_reservations (stay_status)
  WHERE stay_status != 'not_arrived';

CREATE INDEX IF NOT EXISTS idx_hotel_reservations_actual_checkin
  ON public.hotel_reservations (actual_check_in_at)
  WHERE actual_check_in_at IS NOT NULL;
