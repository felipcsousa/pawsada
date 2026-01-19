-- Simplified Capacity Mode
-- Adds capacity_mode to hotels and capacity_control to wings
-- Allows hotels to operate without capacity validation

-- Enum for hotel capacity mode
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'capacity_mode') THEN
    CREATE TYPE capacity_mode AS ENUM ('managed', 'simplified');
  END IF;
END $$;

-- Add capacity_mode to hotels (default: managed for backwards compatibility)
ALTER TABLE public.hotels
ADD COLUMN IF NOT EXISTS capacity_mode capacity_mode NOT NULL DEFAULT 'managed';

-- Add capacity_control to wings (default: true for backwards compatibility)
ALTER TABLE public.hotel_wings
ADD COLUMN IF NOT EXISTS capacity_control boolean NOT NULL DEFAULT true;

-- Index for quick filtering of simplified wings
CREATE INDEX IF NOT EXISTS hotel_wings_capacity_control_idx 
ON public.hotel_wings(hotel_id, capacity_control) 
WHERE capacity_control = false;

-- Comment for documentation
COMMENT ON COLUMN public.hotels.capacity_mode IS 
  'managed: full capacity control with max_pets validation. simplified: no capacity limits, explicit wing selection.';

COMMENT ON COLUMN public.hotel_wings.capacity_control IS 
  'When false, max_pets is ignored and reservations are not validated for availability.';
