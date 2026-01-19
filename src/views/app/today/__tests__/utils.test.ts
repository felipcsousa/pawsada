import { buildActivityFeedItems, buildWeeklyOccupancyChartData } from "../utils";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";
import type { ReservationRecord, HotelActivityEvent } from "@/lib/supabase/reservations";

const baseWing = (overrides: Partial<WingAvailabilityPayload>): WingAvailabilityPayload => ({
  id: "wing-base",
  hotel_id: "hotel-1",
  name: "Ala Teste",
  description: null,
  allowed_species: ["dog"],
  max_pets: 10,
  sharing_policy: "mixed",
  pricing_strategy: "per_pet",
  base_daily_rate: 0,
  price_per_pet: 0,
  additional_pet_rate: null,
  max_pets_per_reservation: null,
  allow_mixed_tutors: true,
  notes: null,
  is_active: true,
  created_at: "",
  updated_at: "",
  special_rates: [],
  pricing_tiers: [],
  blocked_periods: [],
  availability: [],
  ...overrides,
} as unknown as WingAvailabilityPayload);

const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "pending_owner_confirmation",
  source: "public_form",
  stay_status: "not_arrived",
  check_in_date: "2025-01-10",
  check_out_date: "2025-01-11",
  check_in_window_start: null,
  check_in_window_end: null,
  check_out_window_start: null,
  check_out_window_end: null,
  actual_check_in_at: null,
  actual_check_out_at: null,
  checked_in_by: null,
  checked_out_by: null,
  pet_count: 1,
  absent_pet_count: 0,
  pet_details: [],
  nightly_rate: null,
  total_amount: null,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Ana",
  tutor_whatsapp: "11999999999",
  tutor_email: "ana@example.com",
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2025-01-08T10:00:00Z",
  updated_at: "2025-01-08T10:00:00Z",
  last_status_note: null,
  last_status_actor: null,
  last_status_changed_at: null,
  tutor_id: null,
  ...overrides,
} as ReservationRecord);

const baseEvent = (overrides: Partial<HotelActivityEvent>): HotelActivityEvent => ({
  id: "event-1",
  reservation_id: "res-1",
  hotel_id: "hotel-1",
  status: "confirmed",
  event_type: "status_change",
  note: null,
  actor_id: null,
  actor_name: "Operador",
  actor_email: null,
  created_at: "2025-01-08T11:00:00Z",
  reservation: baseReservation(),
  ...overrides,
} as unknown as HotelActivityEvent);

describe("buildWeeklyOccupancyChartData", () => {
  it("agrega a ocupação dos últimos dias e ignora alas bloqueadas", () => {
    const wings: WingAvailabilityPayload[] = [
      baseWing({
        id: "wing-1",
        max_pets: 5,
        availability: [
          {
            date: "2025-01-01",
            reservedPets: 3,
            hardReservedPets: 2,
            softReservedPets: 1,
            remainingPets: 3,
            occupancyPercent: 40,
            status: "available",
            blockedReason: null,
          },
        ],
      }),
      baseWing({
        id: "wing-2",
        max_pets: 4,
        availability: [
          {
            date: "2025-01-01",
            reservedPets: 4,
            hardReservedPets: 3,
            softReservedPets: 1,
            remainingPets: 0,
            occupancyPercent: 100,
            status: "blocked",
            blockedReason: "Manutenção",
          },
        ],
      }),
    ];

    const result = buildWeeklyOccupancyChartData({
      wings,
      startIso: "2025-01-01",
      endIso: "2025-01-01",
    });

    expect(result).toEqual([
      {
        date: "2025-01-01",
        name: "Qua",
        ocupacao: 5,
        total: 5,
      },
    ]);
  });

  it("excludes simplified wings (capacity_control=false) from occupancy totals", () => {
    const wings: WingAvailabilityPayload[] = [
      baseWing({
        id: "managed-wing",
        max_pets: 5,
        capacity_control: true,
        availability: [
          {
            date: "2025-01-01",
            reservedPets: 2,
            hardReservedPets: 2,
            softReservedPets: 0,
            remainingPets: 3,
            occupancyPercent: 40,
            status: "available",
            blockedReason: null,
          },
        ],
      }),
      baseWing({
        id: "simplified-wing",
        max_pets: 10,
        capacity_control: false, // Simplified mode
        availability: [
          {
            date: "2025-01-01",
            reservedPets: 5,
            hardReservedPets: 5,
            softReservedPets: 0,
            remainingPets: null,
            occupancyPercent: 0,
            status: "available",
            blockedReason: null,
          },
        ],
      }),
    ];

    const result = buildWeeklyOccupancyChartData({
      wings,
      startIso: "2025-01-01",
      endIso: "2025-01-01",
    });

    // Should only count managed wing: 2 reserved pets / 5 total capacity
    expect(result).toEqual([
      {
        date: "2025-01-01",
        name: "Qua",
        ocupacao: 2,
        total: 5,
      },
    ]);
  });

  it("returns zeros when all wings are simplified", () => {
    const wings: WingAvailabilityPayload[] = [
      baseWing({
        id: "simplified-1",
        max_pets: 10,
        capacity_control: false,
        availability: [
          {
            date: "2025-01-01",
            reservedPets: 5,
            hardReservedPets: 5,
            softReservedPets: 0,
            remainingPets: null,
            occupancyPercent: 0,
            status: "available",
            blockedReason: null,
          },
        ],
      }),
    ];

    const result = buildWeeklyOccupancyChartData({
      wings,
      startIso: "2025-01-01",
      endIso: "2025-01-01",
    });

    // All simplified = no capacity to track
    expect(result).toEqual([
      {
        date: "2025-01-01",
        name: "Qua",
        ocupacao: 0,
        total: 0,
      },
    ]);
  });
});

describe("buildActivityFeedItems", () => {
  it("combina eventos e reservas recentes sem duplicar itens", () => {
    const now = new Date("2025-01-08T12:00:00Z");
    const reservationWithEvent = baseReservation({ id: "res-1" });
    const newReservation = baseReservation({
      id: "res-2",
      tutor_name: "Bruno",
      created_at: "2025-01-08T09:30:00Z",
    });

    const event = baseEvent({
      reservation_id: reservationWithEvent.id,
      reservation: reservationWithEvent,
      created_at: "2025-01-08T11:00:00Z",
    });

    const items = buildActivityFeedItems({
      events: [event],
      reservations: [reservationWithEvent, newReservation],
      now,
      windowDays: 1,
      limit: 5,
    });

    expect(items).toHaveLength(2);
    expect(items[0].id).toBe(event.id);
    expect(items[1].title).toContain("Bruno");
  });
});
