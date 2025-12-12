-- Hotel capacity configuration: wings, pricing, special periods and reservation engine

-- Enums for species, sharing, pricing and reservation lifecycle
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pet_species') THEN
    CREATE TYPE pet_species AS ENUM ('dog', 'cat');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wing_sharing_policy') THEN
    CREATE TYPE wing_sharing_policy AS ENUM ('exclusive', 'same_owner', 'mixed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wing_pricing_strategy') THEN
    CREATE TYPE wing_pricing_strategy AS ENUM ('per_pet', 'base_plus_pet', 'tiered');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
    CREATE TYPE reservation_status AS ENUM ('pending_owner_confirmation', 'owner_contacted', 'confirmed', 'declined', 'cancelled');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_source') THEN
    CREATE TYPE reservation_source AS ENUM ('public_form', 'internal', 'imported');
  END IF;
END $$;

-- Additional knobs on hotels for alert threshold / holds
ALTER TABLE public.hotels
  ADD COLUMN IF NOT EXISTS capacity_alert_threshold integer NOT NULL DEFAULT 80,
  ADD COLUMN IF NOT EXISTS reservation_hold_hours integer NOT NULL DEFAULT 24;

-- Wings host species-specific capacity slices
CREATE TABLE IF NOT EXISTS public.hotel_wings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES public.hotels(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  allowed_species pet_species[] NOT NULL DEFAULT ARRAY['dog','cat']::pet_species[],
  max_pets integer NOT NULL CHECK (max_pets > 0),
  sharing_policy wing_sharing_policy NOT NULL DEFAULT 'exclusive',
  pricing_strategy wing_pricing_strategy NOT NULL DEFAULT 'per_pet',
  base_daily_rate numeric(10,2) NOT NULL DEFAULT 0,
  price_per_pet numeric(10,2) NOT NULL DEFAULT 0,
  additional_pet_rate numeric(10,2),
  max_pets_per_reservation integer,
  allow_mixed_tutors boolean NOT NULL DEFAULT false,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hotel_wings_hotel_id_idx ON public.hotel_wings(hotel_id);

-- Tiered prices (discounts by volume)
CREATE TABLE IF NOT EXISTS public.hotel_wing_pricing_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wing_id uuid NOT NULL REFERENCES public.hotel_wings(id) ON DELETE CASCADE,
  min_pets integer NOT NULL DEFAULT 1 CHECK (min_pets > 0),
  max_pets integer NOT NULL CHECK (max_pets >= min_pets),
  price_per_pet numeric(10,2),
  total_price numeric(10,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hotel_wing_pricing_tiers_wing_id_idx ON public.hotel_wing_pricing_tiers(wing_id);

-- Special date-based overrides
CREATE TABLE IF NOT EXISTS public.hotel_wing_special_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wing_id uuid NOT NULL REFERENCES public.hotel_wings(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  pricing_strategy wing_pricing_strategy,
  base_daily_rate numeric(10,2),
  price_per_pet numeric(10,2),
  additional_pet_rate numeric(10,2),
  label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_date <= end_date)
);

CREATE INDEX IF NOT EXISTS hotel_wing_special_rates_wing_id_idx ON public.hotel_wing_special_rates(wing_id);
CREATE INDEX IF NOT EXISTS hotel_wing_special_rates_period_idx ON public.hotel_wing_special_rates(wing_id, start_date, end_date);

-- Manual blocks for maintenance/quarantine
CREATE TABLE IF NOT EXISTS public.hotel_wing_blocked_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wing_id uuid NOT NULL REFERENCES public.hotel_wings(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  CHECK (start_date <= end_date)
);

CREATE INDEX IF NOT EXISTS hotel_wing_blocked_periods_idx ON public.hotel_wing_blocked_periods(wing_id, start_date, end_date);

-- Reservation pipeline (requests + confirmed stays)
CREATE TABLE IF NOT EXISTS public.hotel_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES public.hotels(id) ON DELETE CASCADE,
  wing_id uuid REFERENCES public.hotel_wings(id) ON DELETE SET NULL,
  status reservation_status NOT NULL DEFAULT 'pending_owner_confirmation',
  source reservation_source NOT NULL DEFAULT 'public_form',
  check_in_date date NOT NULL,
  check_out_date date NOT NULL,
  check_in_window_start time,
  check_in_window_end time,
  check_out_window_start time,
  check_out_window_end time,
  pet_count integer NOT NULL CHECK (pet_count > 0),
  pet_details jsonb NOT NULL DEFAULT '[]'::jsonb,
  nightly_rate numeric(10,2),
  total_amount numeric(10,2),
  currency text NOT NULL DEFAULT 'BRL',
  tutor_name text NOT NULL,
  tutor_whatsapp text NOT NULL,
  tutor_email text,
  notes text,
  hold_expires_at timestamptz,
  alert_triggered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (check_in_date <= check_out_date)
);

CREATE INDEX IF NOT EXISTS hotel_reservations_hotel_id_idx ON public.hotel_reservations(hotel_id);
CREATE INDEX IF NOT EXISTS hotel_reservations_wing_id_idx ON public.hotel_reservations(wing_id);
CREATE INDEX IF NOT EXISTS hotel_reservations_period_idx ON public.hotel_reservations(hotel_id, check_in_date, check_out_date, status);

-- Availability helper view for capacity checks (materialized via queries later)
CREATE OR REPLACE VIEW public.hotel_wing_availability AS
SELECT
  w.id AS wing_id,
  d::date AS day,
  w.max_pets,
  COALESCE(
    (
      SELECT SUM(r.pet_count)
      FROM public.hotel_reservations r
      WHERE r.wing_id = w.id
        AND r.status IN ('pending_owner_confirmation', 'owner_contacted', 'confirmed')
        AND daterange(r.check_in_date, r.check_out_date, '[)') @> d::date
    ), 0
  ) AS reserved_pets
FROM public.hotel_wings w
CROSS JOIN LATERAL generate_series(current_date, current_date + INTERVAL '90 days', '1 day') AS d;

-- Basic RLS policies so cada dono vê/edita só seu hotel
ALTER TABLE public.hotel_wings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_wing_pricing_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_wing_special_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_wing_blocked_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_reservations ENABLE ROW LEVEL SECURITY;

-- Helper function to check if auth user owns the hotel
CREATE OR REPLACE FUNCTION public.is_hotel_owner(hotel_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.hotels h
    WHERE h.id = hotel_id AND h.owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policies for wings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wings' AND policyname = 'Hotel owners manage wings'
  ) THEN
    CREATE POLICY "Hotel owners manage wings"
      ON public.hotel_wings
      FOR ALL
      USING (is_hotel_owner(hotel_id))
      WITH CHECK (is_hotel_owner(hotel_id));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_pricing_tiers' AND policyname = 'Hotel owners manage tiers'
  ) THEN
    CREATE POLICY "Hotel owners manage tiers"
      ON public.hotel_wing_pricing_tiers
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_pricing_tiers.wing_id AND is_hotel_owner(w.hotel_id)
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_pricing_tiers.wing_id AND is_hotel_owner(w.hotel_id)
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_special_rates' AND policyname = 'Hotel owners manage special rates'
  ) THEN
    CREATE POLICY "Hotel owners manage special rates"
      ON public.hotel_wing_special_rates
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_special_rates.wing_id AND is_hotel_owner(w.hotel_id)
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_special_rates.wing_id AND is_hotel_owner(w.hotel_id)
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_wing_blocked_periods' AND policyname = 'Hotel owners manage blocks'
  ) THEN
    CREATE POLICY "Hotel owners manage blocks"
      ON public.hotel_wing_blocked_periods
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_blocked_periods.wing_id AND is_hotel_owner(w.hotel_id)
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.hotel_wings w
          WHERE w.id = hotel_wing_blocked_periods.wing_id AND is_hotel_owner(w.hotel_id)
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'hotel_reservations' AND policyname = 'Hotel owners manage reservations'
  ) THEN
    CREATE POLICY "Hotel owners manage reservations"
      ON public.hotel_reservations
      FOR ALL
      USING (is_hotel_owner(hotel_id))
      WITH CHECK (is_hotel_owner(hotel_id));
  END IF;
END $$;
