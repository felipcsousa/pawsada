import { buildWingCalendar, wingSupportsRequest } from "@/domains/reservations/services/capacityEngine";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { WingRecord } from "@/lib/supabase/wings";

const baseWing: WingRecord = {
  id: "wing-1",
  hotel_id: "hotel-1",
  name: "Suíte Teste",
  description: null,
  allowed_species: ["dog"],
  max_pets: 3,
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
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: baseWing.id,
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2024-02-01",
  check_out_date: "2024-02-03",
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
  tutor_name: "Tutor",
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
  tutor_id: "tutor-a",
};

describe("buildWingCalendar - sharing policies", () => {
  it("treats same-owner wings as fully occupied once any reservation exists", () => {
    const calendar = buildWingCalendar({
      wing: { ...baseWing, sharing_policy: "same_owner" },
      reservations: [baseReservation],
      blockedPeriods: [],
      startDate: "2024-02-01",
      endDate: "2024-02-03",
      alertThreshold: 80,
    });

    const day = calendar.find((entry) => entry.date === "2024-02-01");
    expect(day).toBeDefined();
    expect(day?.remainingPets).toBe(0);
    expect(day?.status).toBe("full");
    expect(day?.occupancyPercent).toBe(100);
  });

  it("keeps mixed wings proportionally available", () => {
    const calendar = buildWingCalendar({
      wing: { ...baseWing, sharing_policy: "mixed" },
      reservations: [baseReservation],
      blockedPeriods: [],
      startDate: "2024-02-01",
      endDate: "2024-02-03",
      alertThreshold: 80,
    });

    const day = calendar.find((entry) => entry.date === "2024-02-01");
    expect(day).toBeDefined();
    expect(day?.remainingPets).toBe(2);
    expect(day?.status).toBe("available");
    expect(day?.occupancyPercent ?? 0).toBeGreaterThan(0);
    expect(day?.occupancyPercent ?? 0).toBeLessThan(80);
  });
});

describe("wingSupportsRequest - simplified mode (capacity_control=false)", () => {
  it("skips capacity validation when capacity_control is false", () => {
    const simplifiedWing = { ...baseWing, capacity_control: false, max_pets: 3 };

    // Request for 10 pets would fail in managed mode, but passes in simplified
    const result = wingSupportsRequest({
      wing: simplifiedWing,
      species: ["dog"],
      petCount: 10,
    });

    expect(result).toBe(true);
  });

  it("still validates species in simplified mode", () => {
    const simplifiedWing = { ...baseWing, capacity_control: false, allowed_species: ["dog" as const] };

    const result = wingSupportsRequest({
      wing: simplifiedWing,
      species: ["cat"],
      petCount: 1,
    });

    expect(result).toBe(false);
  });

  it("respects max_pets in managed mode (capacity_control=true)", () => {
    const managedWing = { ...baseWing, capacity_control: true, max_pets: 3 };

    const result = wingSupportsRequest({
      wing: managedWing,
      species: ["dog"],
      petCount: 5,
    });

    expect(result).toBe(false);
  });

  it("respects max_pets_per_reservation in managed mode", () => {
    const managedWing = { ...baseWing, capacity_control: true, max_pets: 10, max_pets_per_reservation: 2 };

    const result = wingSupportsRequest({
      wing: managedWing,
      species: ["dog"],
      petCount: 3,
    });

    expect(result).toBe(false);
  });

  it("ignores max_pets_per_reservation in simplified mode", () => {
    const simplifiedWing = { ...baseWing, capacity_control: false, max_pets: 10, max_pets_per_reservation: 2 };

    const result = wingSupportsRequest({
      wing: simplifiedWing,
      species: ["dog"],
      petCount: 5,
    });

    expect(result).toBe(true);
  });
});
