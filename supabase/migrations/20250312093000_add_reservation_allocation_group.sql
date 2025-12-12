ALTER TABLE public.hotel_reservations
  ADD COLUMN IF NOT EXISTS allocation_group_id uuid;

CREATE INDEX IF NOT EXISTS hotel_reservations_allocation_group_idx
  ON public.hotel_reservations(allocation_group_id);
