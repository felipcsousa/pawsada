-- Add visibility flags
ALTER TABLE public.hotels
  ADD COLUMN IF NOT EXISTS show_hours_public boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_description_public boolean NOT NULL DEFAULT true;

-- Bucket for hotel cover images
INSERT INTO storage.buckets (id, name, public)
VALUES ('hotel-covers', 'hotel-covers', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for hotel-covers
DO $$
BEGIN
  -- Read for everyone (public bucket)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public read hotel covers'
  ) THEN
    CREATE POLICY "Public read hotel covers"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'hotel-covers');
  END IF;

  -- Authenticated users can upload/update their own objects
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated upload hotel covers'
  ) THEN
    CREATE POLICY "Authenticated upload hotel covers"
      ON storage.objects FOR INSERT
      WITH CHECK (bucket_id = 'hotel-covers' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated update hotel covers'
  ) THEN
    CREATE POLICY "Authenticated update hotel covers"
      ON storage.objects FOR UPDATE
      USING (bucket_id = 'hotel-covers' AND auth.role() = 'authenticated')
      WITH CHECK (bucket_id = 'hotel-covers' AND auth.role() = 'authenticated');
  END IF;
END $$;
