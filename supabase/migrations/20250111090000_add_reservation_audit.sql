-- Reservation audit trail and last status metadata

ALTER TABLE public.hotel_reservations
  ADD COLUMN IF NOT EXISTS last_status_note text,
  ADD COLUMN IF NOT EXISTS last_status_actor text,
  ADD COLUMN IF NOT EXISTS last_status_changed_at timestamptz;

CREATE TABLE IF NOT EXISTS public.hotel_reservation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.hotel_reservations(id) ON DELETE CASCADE,
  hotel_id uuid NOT NULL REFERENCES public.hotels(id) ON DELETE CASCADE,
  status public.reservation_status NOT NULL,
  note text,
  actor_id uuid,
  actor_name text,
  actor_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hotel_reservation_events_reservation_id_idx
  ON public.hotel_reservation_events(reservation_id);

CREATE INDEX IF NOT EXISTS hotel_reservation_events_hotel_id_idx
  ON public.hotel_reservation_events(hotel_id);

ALTER TABLE public.hotel_reservation_events ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'hotel_reservation_events'
      AND policyname = 'Hotel owners manage reservation events'
  ) THEN
    CREATE POLICY "Hotel owners manage reservation events"
      ON public.hotel_reservation_events
      FOR ALL
      USING (is_hotel_owner(hotel_id))
      WITH CHECK (is_hotel_owner(hotel_id));
  END IF;
END $$;
