ALTER TABLE public.hotel_reservations
  ADD COLUMN price_adjustment_reason text,
  ADD COLUMN absent_pet_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.hotel_reservations
  ADD CONSTRAINT hotel_reservations_absent_pet_count_check
  CHECK (absent_pet_count >= 0 AND absent_pet_count <= pet_count);

ALTER TABLE public.hotel_reservation_events
  ADD COLUMN event_type text NOT NULL DEFAULT 'status_change';
