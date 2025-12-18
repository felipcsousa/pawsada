import { assertWingAvailability } from "@/lib/reservations/reservationValidation";
import type { WingReservationSnapshot } from "@/lib/reservations/reservationValidation";
import type { WingWithRelations } from "@/lib/supabase/wings";

const wingBase: WingWithRelations = {
  id: "wing-1",
  hotel_id: "hotel-1",
  name: "Suíte exclusiva",
  description: null,
  allowed_species: ["dog"],
  max_pets: 3,
  sharing_policy: "same_owner",
  pricing_strategy: "per_pet",
  base_daily_rate: 0,
  price_per_pet: 100,
  additional_pet_rate: null,
  max_pets_per_reservation: null,
  allow_mixed_tutors: false,
  notes: null,
  is_active: true,
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
  special_rates: [],
  pricing_tiers: [],
  blocked_periods: [],
};

const overlappingReservation: WingReservationSnapshot = {
  id: "res-1",
  status: "confirmed",
  pet_count: 1,
  check_in_date: "2024-03-01",
  check_out_date: "2024-03-05",
  hold_expires_at: null,
  tutor_id: "tutor-existing",
};

describe("assertWingAvailability - sharing policies", () => {
  it("blocks exclusive wings when another tutor already occupies the slot", () => {
    expect(() =>
      assertWingAvailability({
        reservations: [overlappingReservation],
        wing: wingBase,
        checkInDate: "2024-03-02",
        checkOutDate: "2024-03-04",
        petCount: 1,
        tutorId: "tutor-new",
      }),
    ).toThrow(/Sem disponibilidade suficiente em Suíte exclusiva/);
  });

  it("allows the same tutor to extend occupancy while respecting capacity", () => {
    expect(() =>
      assertWingAvailability({
        reservations: [overlappingReservation],
        wing: wingBase,
        checkInDate: "2024-03-02",
        checkOutDate: "2024-03-04",
        petCount: 2,
        tutorId: "tutor-existing",
      }),
    ).not.toThrow();
  });
});
