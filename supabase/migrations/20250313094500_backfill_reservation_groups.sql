DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'hotel_reservations'
      AND column_name = 'allocation_group_id'
  ) THEN
    ALTER TABLE public.hotel_reservations
      ADD COLUMN allocation_group_id uuid;
  END IF;
END $$;

DO $$
DECLARE
  rec RECORD;
  group_uuid uuid;
BEGIN
  FOR rec IN
    SELECT tutor_whatsapp, check_in_date, check_out_date
    FROM public.hotel_reservations
    WHERE allocation_group_id IS NULL
      AND notes LIKE '%[Pawsada] Parte%'
    GROUP BY tutor_whatsapp, check_in_date, check_out_date
    HAVING COUNT(*) > 1
  LOOP
    group_uuid := gen_random_uuid();
    UPDATE public.hotel_reservations
    SET allocation_group_id = group_uuid
    WHERE allocation_group_id IS NULL
      AND tutor_whatsapp = rec.tutor_whatsapp
      AND check_in_date = rec.check_in_date
      AND check_out_date = rec.check_out_date
      AND notes LIKE '%[Pawsada] Parte%';
  END LOOP;
END $$;
