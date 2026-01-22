-- Add logo_url column to hotels table
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS logo_url TEXT;
