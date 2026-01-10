-- Phase 3.2: Add changes_json column to hotel_reservation_events for complete audit trail
-- This allows tracking before/after values for all reservation changes

-- Add column to store change diffs
ALTER TABLE public.hotel_reservation_events 
  ADD COLUMN IF NOT EXISTS changes_json JSONB DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.hotel_reservation_events.changes_json IS 
  'Stores before/after values for field changes. Format: { "field_name": { "before": value, "after": value } }';

-- Add index on changes_json for faster queries if needed
CREATE INDEX IF NOT EXISTS hotel_reservation_events_changes_json_idx 
  ON public.hotel_reservation_events USING GIN (changes_json);
