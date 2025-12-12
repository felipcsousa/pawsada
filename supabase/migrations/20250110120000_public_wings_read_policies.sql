-- Allow public (anon) SELECT for published hotels with active wings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wings' AND policyname = 'Public can view active wings of published hotels'
  ) THEN
    CREATE POLICY "Public can view active wings of published hotels"
      ON public.hotel_wings
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.hotels h
          WHERE h.id = hotel_wings.hotel_id
            AND h.is_published = true
            AND hotel_wings.is_active = true
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_pricing_tiers' AND policyname = 'Public can view tiers of published active wings'
  ) THEN
    CREATE POLICY "Public can view tiers of published active wings"
      ON public.hotel_wing_pricing_tiers
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.hotel_wings w
          JOIN public.hotels h ON h.id = w.hotel_id
          WHERE w.id = hotel_wing_pricing_tiers.wing_id
            AND w.is_active = true
            AND h.is_published = true
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_special_rates' AND policyname = 'Public can view special rates of published active wings'
  ) THEN
    CREATE POLICY "Public can view special rates of published active wings"
      ON public.hotel_wing_special_rates
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.hotel_wings w
          JOIN public.hotels h ON h.id = w.hotel_id
          WHERE w.id = hotel_wing_special_rates.wing_id
            AND w.is_active = true
            AND h.is_published = true
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_blocked_periods' AND policyname = 'Public can view blocks of published active wings'
  ) THEN
    CREATE POLICY "Public can view blocks of published active wings"
      ON public.hotel_wing_blocked_periods
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.hotel_wings w
          JOIN public.hotels h ON h.id = w.hotel_id
          WHERE w.id = hotel_wing_blocked_periods.wing_id
            AND w.is_active = true
            AND h.is_published = true
        )
      );
  END IF;
END $$;
