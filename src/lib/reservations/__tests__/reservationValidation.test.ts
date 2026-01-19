import { assertWingAvailability, isRangeBlocked, fetchWingReservations } from "@/lib/reservations/reservationValidation";
import type { WingReservationSnapshot } from "@/lib/reservations/reservationValidation";
import type { WingWithRelations } from "@/lib/supabase/wings";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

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
  capacity_control: true,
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

describe("isRangeBlocked", () => {
  it("detects overlapping blocked periods", () => {
    const wing: WingWithRelations = {
      ...wingBase,
      blocked_periods: [
        {
          id: "block-1",
          wing_id: "wing-1",
          start_date: "2024-07-10",
          end_date: "2024-07-15",
          reason: "Manutenção",
          created_at: "2024-01-01T00:00:00.000Z",
          created_by: null,
        },
      ],
    };

    expect(isRangeBlocked(wing, "2024-07-12", "2024-07-18")).toBe(true);
    expect(isRangeBlocked(wing, "2024-07-16", "2024-07-18")).toBe(false);
  });
});

describe("fetchWingReservations", () => {
  function createMockClient(mockData: WingReservationSnapshot[]) {
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      lte: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      then: (resolve: (value: { data: WingReservationSnapshot[]; error: null }) => void) =>
        Promise.resolve({ data: mockData, error: null }).then(resolve),
    };
    const from = jest.fn(() => query);
    return { from } as unknown as SupabaseClient<Database>;
  }

  it("caches queries per wing and date range", async () => {
    const cache = new Map<string, WingReservationSnapshot[]>();
    const mockData: WingReservationSnapshot[] = [
      {
        id: "res-2",
        status: "confirmed",
        pet_count: 1,
        check_in_date: "2024-08-01",
        check_out_date: "2024-08-03",
        hold_expires_at: null,
        tutor_id: "tutor-1",
      },
    ];

    const mockClient = createMockClient(mockData);

    const first = await fetchWingReservations({
      hotelId: "hotel-1",
      wingId: "wing-2",
      cache,
      dateRange: { start: "2024-08-01", end: "2024-08-05" },
      client: mockClient,
    });

    // Change mock data to empty array - but cache should return first result
    const mockClient2 = createMockClient([]);
    const second = await fetchWingReservations({
      hotelId: "hotel-1",
      wingId: "wing-2",
      cache,
      dateRange: { start: "2024-08-01", end: "2024-08-05" },
      client: mockClient2,
    });

    expect(second).toBe(first);
    // mockClient2.from should not be called because result was cached
    expect((mockClient2 as unknown as { from: jest.Mock }).from).not.toHaveBeenCalled();
    expect(first[0]?.id).toBe("res-2");
  });
});
