import { buildWingCalendar, createCapacityContext } from "@/lib/capacity/capacityEngine";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { BlockedPeriodRecord, WingRecord } from "@/lib/supabase/wings";

const baseWing: WingRecord = {
  id: "wing-opt-1",
  hotel_id: "hotel-opt-1",
  name: "Optimization Test Suite",
  description: null,
  allowed_species: ["dog"],
  max_pets: 5,
  sharing_policy: "mixed",
  pricing_strategy: "per_pet",
  base_daily_rate: 0,
  price_per_pet: 100,
  additional_pet_rate: null,
  max_pets_per_reservation: null,
  allow_mixed_tutors: true,
  notes: null,
  is_active: true,
  capacity_control: true,
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
};

const baseReservation: ReservationRecord = {
  id: "res-opt-1",
  hotel_id: "hotel-opt-1",
  wing_id: baseWing.id,
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2024-03-10", // Check-in
  check_out_date: "2024-03-12", // Check-out (2 nights: 10th, 11th)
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
  tutor_name: "Tutor Opt",
  tutor_whatsapp: "5500000",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
  last_status_changed_at: null,
  last_status_note: null,
  last_status_actor: null,
  alert_triggered: false,
  tutor_id: "tutor-opt",
};

const blockedPeriod: BlockedPeriodRecord = {
  id: "block-1",
  wing_id: baseWing.id,
  start_date: "2024-03-15",
  end_date: "2024-03-16", // Inclusive end
  reason: "Maintenance",
  created_at: "2024-01-01T00:00:00.000Z",
  created_by: null,
};

describe("capacityEngine Optimization Verification", () => {
  it("correctly handles reservation boundaries (exclusive end)", () => {
    const calendar = buildWingCalendar({
      wing: baseWing,
      reservations: [baseReservation],
      blockedPeriods: [],
      startDate: "2024-03-09",
      endDate: "2024-03-13",
      alertThreshold: 80,
    });

    // 2024-03-09: Before check-in (Empty)
    const day9 = calendar.find((d) => d.date === "2024-03-09");
    expect(day9?.hardReservedPets).toBe(0);

    // 2024-03-10: Check-in day (Occupied)
    const day10 = calendar.find((d) => d.date === "2024-03-10");
    expect(day10?.hardReservedPets).toBe(1);

    // 2024-03-11: Middle day (Occupied)
    const day11 = calendar.find((d) => d.date === "2024-03-11");
    expect(day11?.hardReservedPets).toBe(1);

    // 2024-03-12: Check-out day (Empty - Exclusive End)
    const day12 = calendar.find((d) => d.date === "2024-03-12");
    expect(day12?.hardReservedPets).toBe(0);

    // 2024-03-13: After check-out (Empty)
    const day13 = calendar.find((d) => d.date === "2024-03-13");
    expect(day13?.hardReservedPets).toBe(0);
  });

  it("correctly handles blocked period boundaries (inclusive end)", () => {
    const calendar = buildWingCalendar({
      wing: baseWing,
      reservations: [],
      blockedPeriods: [blockedPeriod],
      startDate: "2024-03-14",
      endDate: "2024-03-17",
      alertThreshold: 80,
    });

    // 2024-03-14: Free
    const day14 = calendar.find((d) => d.date === "2024-03-14");
    expect(day14?.status).not.toBe("blocked");

    // 2024-03-15: Blocked Start
    const day15 = calendar.find((d) => d.date === "2024-03-15");
    expect(day15?.status).toBe("blocked");

    // 2024-03-16: Blocked End (Inclusive)
    const day16 = calendar.find((d) => d.date === "2024-03-16");
    expect(day16?.status).toBe("blocked");

    // 2024-03-17: Free
    const day17 = calendar.find((d) => d.date === "2024-03-17");
    expect(day17?.status).not.toBe("blocked");
  });
});

describe("Capacity Context Optimization", () => {
  it("reuses context for multiple calendar generations", () => {
    const startDate = "2024-03-09";
    const endDate = "2024-03-13";
    const context = createCapacityContext(startDate, endDate);

    // Verify context structure
    expect(context.intervalDates).toHaveLength(5); // 09, 10, 11, 12, 13
    expect(context.dateToIndex.get("2024-03-09")).toBe(0);
    expect(context.dateToIndex.get("2024-03-13")).toBe(4);

    // Call buildWingCalendar with context
    const calendar1 = buildWingCalendar({
      wing: baseWing,
      reservations: [baseReservation],
      blockedPeriods: [],
      startDate,
      endDate,
      alertThreshold: 80,
      context,
    });

    // Verify result is correct
    const day10 = calendar1.find((d) => d.date === "2024-03-10");
    expect(day10?.hardReservedPets).toBe(1);

    // Call again with same context (simulating loop)
    const calendar2 = buildWingCalendar({
      wing: baseWing,
      reservations: [], // Empty reservations
      blockedPeriods: [],
      startDate,
      endDate,
      alertThreshold: 80,
      context,
    });

    expect(calendar2).toHaveLength(5);
    expect(calendar2[0].date).toBe("2024-03-09");
  });
});
