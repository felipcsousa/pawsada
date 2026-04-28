ALTER TABLE public.hotel_reservations
  ADD COLUMN IF NOT EXISTS check_in_signature_status text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'hotel_reservations_check_in_signature_status_valid'
  ) THEN
    ALTER TABLE public.hotel_reservations
      ADD CONSTRAINT hotel_reservations_check_in_signature_status_valid
      CHECK (
        check_in_signature_status IS NULL
        OR check_in_signature_status IN ('collected', 'skipped')
      );
  END IF;
END $$;
