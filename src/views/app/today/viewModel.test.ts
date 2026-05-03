import {
  buildTodayOverview,
  checkAllSimplifiedMode,
} from "./viewModel";
import type { ReservationRecord } from "@/domains/reservations";
import type { WingWithRelations } from "@/domains/wings";

const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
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
  total_amount: 100,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Tutor",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2025-01-09T10:00:00Z",
  updated_at: "2025-01-09T10:00:00Z",
  last_status_note: null,
  last_status_actor: null,
  last_status_changed_at: null,
  tutor_id: null,
  ...overrides,
} as ReservationRecord);

const baseWing = (overrides: Partial<WingWithRelations> = {}): WingWithRelations => ({
  id: "wing-1",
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
  capacity_control: true,
  created_at: "",
  updated_at: "",
  ...overrides,
} as WingWithRelations);

describe("buildTodayOverview", () => {
  it("computes checkins, checkouts, pending, inHouse, revenue, occupancy", () => {
    const todayIso = "2025-01-10";
    const reservations = [
      baseReservation({
        id: "r1",
        status: "confirmed",
        stay_status: "not_arrived",
        check_in_date: todayIso,
        pet_count: 2,
        total_amount: 200,
      }),
      baseReservation({
        id: "r2",
        stay_status: "checked_in",
        check_out_date: todayIso,
        pet_count: 3,
        total_amount: 150,
      }),
      baseReservation({
        id: "r3",
        stay_status: "checked_in",
        check_out_date: "2025-01-15", // not today
        pet_count: 4,
        total_amount: 300,
      }),
      baseReservation({
        id: "r4",
        status: "pending_owner_confirmation",
        total_amount: 50,
      }),
    ];
    const wings = [baseWing({ max_pets: 10 })];

    const overview = buildTodayOverview(reservations, wings, todayIso);

    expect(overview.checkins).toBe(1); // r1
    expect(overview.checkouts).toBe(1); // r2
    expect(overview.pending).toBe(1); // r4
    expect(overview.inHouse).toBe(7); // r2(3) + r3(4) - checked_in
    expect(overview.revenue).toBe(700); // 200 + 150 + 300 + 50
    expect(overview.occupancy).toBe(70); // 7/10 * 100
  });

  it("returns 0 occupancy when all wings are simplified", () => {
    const reservations = [
      baseReservation({ stay_status: "checked_in", pet_count: 5 }),
    ];
    const wings = [baseWing({ capacity_control: false })];

    const overview = buildTodayOverview(reservations, wings, "2025-01-10");
    expect(overview.occupancy).toBe(0);
  });

  it("uses final_total_amount when available, falls back to total_amount", () => {
    const reservations = [
      baseReservation({ total_amount: 100, final_total_amount: 150 }),
      baseReservation({ total_amount: 200, final_total_amount: null }),
    ];
    const overview = buildTodayOverview(reservations, [], "2025-01-10");
    expect(overview.revenue).toBe(350); // 150 + 200
  });
});

describe("checkAllSimplifiedMode", () => {
  it("returns true when all wings have capacity_control=false", () => {
    const wings = [
      baseWing({ capacity_control: false }),
      baseWing({ id: "wing-2", capacity_control: false }),
    ];
    expect(checkAllSimplifiedMode(wings)).toBe(true);
  });

  it("returns false when at least one wing has capacity_control=true", () => {
    const wings = [
      baseWing({ capacity_control: true }),
      baseWing({ id: "wing-2", capacity_control: false }),
    ];
    expect(checkAllSimplifiedMode(wings)).toBe(false);
  });

  it("returns false when wings array is empty", () => {
    expect(checkAllSimplifiedMode([])).toBe(false);
  });
});
