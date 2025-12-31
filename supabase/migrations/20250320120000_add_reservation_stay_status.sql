DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_stay_status') THEN
    CREATE TYPE reservation_stay_status AS ENUM ('not_arrived', 'checked_in', 'checked_out', 'no_show');
  END IF;
END $$;

ALTER TABLE public.hotel_reservations
  ADD COLUMN IF NOT EXISTS stay_status reservation_stay_status NOT NULL DEFAULT 'not_arrived',
  ADD COLUMN IF NOT EXISTS actual_check_in_at timestamptz,
  ADD COLUMN IF NOT EXISTS actual_check_out_at timestamptz,
  ADD COLUMN IF NOT EXISTS checked_in_by uuid,
  ADD COLUMN IF NOT EXISTS checked_out_by uuid,
  ADD COLUMN IF NOT EXISTS check_in_note text,
  ADD COLUMN IF NOT EXISTS check_out_note text,
  ADD COLUMN IF NOT EXISTS no_show_note text,
  ADD COLUMN IF NOT EXISTS final_total_amount numeric(10,2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'hotel_reservations_actual_checkout_after_checkin'
  ) THEN
    ALTER TABLE public.hotel_reservations
      ADD CONSTRAINT hotel_reservations_actual_checkout_after_checkin
      CHECK (
        actual_check_in_at IS NULL
        OR actual_check_out_at IS NULL
        OR actual_check_out_at >= actual_check_in_at
      );
  END IF;
END $$;
