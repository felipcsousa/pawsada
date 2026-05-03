import {
  buildSearchIndex,
  filterReservations,
  buildReservationItems,
  buildFilterCounts,
  buildStats,
} from "./viewModel";
import type { ReservationRecord } from "@/domains/reservations";
import type { ReservationFilterKey } from "./types";

const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "pending_owner_confirmation",
  source: "public_form",
  stay_status: "not_arrived",
  check_in_date: "2024-01-10",
  check_out_date: "2024-01-15",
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
  tutor_name: "John Doe",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2024-01-09T10:00:00Z",
  updated_at: "2024-01-09T10:00:00Z",
  last_status_note: null,
  last_status_actor: null,
  last_status_changed_at: null,
  tutor_id: null,
  ...overrides,
} as ReservationRecord);

describe("buildSearchIndex", () => {
  it("indexes tutor name and pet names", () => {
    const reservations = [
      baseReservation({ id: "r1", tutor_name: "John Doe", pet_details: [{ name: "Rex" }] }),
      baseReservation({ id: "r2", tutor_name: "Jane Smith" }),
    ];
    const index = buildSearchIndex(reservations);
    expect(index.get("r1")).toBe("john doe rex");
    expect(index.get("r2")).toBe("jane smith");
  });
});

describe("filterReservations", () => {
  const reservations = [
    baseReservation({ id: "r1", status: "pending_owner_confirmation", tutor_name: "John" }),
    baseReservation({ id: "r2", status: "confirmed", tutor_name: "Jane" }),
    baseReservation({ id: "r3", status: "confirmed", tutor_name: "Bob" }),
  ];
  const index = buildSearchIndex(reservations);

  it("filters by status", () => {
    const result = filterReservations(reservations, ["confirmed"], "", index);
    expect(result).toHaveLength(2);
    expect(result.every((r) => r.status === "confirmed")).toBe(true);
  });

  it("returns all when statuses is empty", () => {
    const result = filterReservations(reservations, [], "", index);
    expect(result).toHaveLength(3);
  });

  it("filters by search term", () => {
    const result = filterReservations(reservations, [], "john", index);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("r1");
  });
});

describe("buildReservationItems", () => {
  it("returns single items when no groups", () => {
    const reservations = [
      baseReservation({ id: "r1" }),
      baseReservation({ id: "r2" }),
    ];
    const items = buildReservationItems(reservations);
    expect(items).toEqual([
      { type: "single", reservation: reservations[0] },
      { type: "single", reservation: reservations[1] },
    ]);
  });

  it("groups reservations by allocation_group_id", () => {
    const reservations = [
      baseReservation({ id: "r1", allocation_group_id: "grp-1", check_in_date: "2024-01-10" }),
      baseReservation({ id: "r2", allocation_group_id: "grp-1", check_in_date: "2024-01-12" }),
    ];
    const items = buildReservationItems(reservations);
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("group");
    if (items[0].type === "group") {
      expect(items[0].reservations).toHaveLength(2);
      // Sorted by check_in_date
      expect(items[0].reservations[0].id).toBe("r1");
      expect(items[0].reservations[1].id).toBe("r2");
    }
  });

  it("returns empty array for empty input", () => {
    expect(buildReservationItems([])).toEqual([]);
  });
});

describe("buildFilterCounts", () => {
  it("counts reservations by status", () => {
    const reservations = [
      baseReservation({ status: "pending_owner_confirmation" }),
      baseReservation({ status: "pending_owner_confirmation" }),
      baseReservation({ status: "confirmed" }),
      baseReservation({ status: "declined" }),
    ];
    const counts = buildFilterCounts(reservations);
    expect(counts).toEqual({
      pending: 2,
      contacted: 0,
      confirmed: 1,
      closed: 1,
      all: 4,
    });
  });
});

describe("buildStats", () => {
  it("computes upcoming check-ins for next 4 days", () => {
    // Use a date that doesn't cross midnight boundary regardless of timezone
    const today = new Date(2024, 0, 10); // Jan 10 2024 in local time
    const checkInDay = (offset: number) => {
      const d = new Date(2024, 0, 10 + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const reservations = [
      baseReservation({ status: "confirmed", stay_status: "not_arrived", check_in_date: checkInDay(0) }),
      baseReservation({ status: "confirmed", stay_status: "not_arrived", check_in_date: checkInDay(3) }),
      baseReservation({ status: "confirmed", stay_status: "not_arrived", check_in_date: checkInDay(10) }), // outside window
      baseReservation({ status: "pending_owner_confirmation", stay_status: "not_arrived", check_in_date: checkInDay(0) }), // not confirmed
      baseReservation({ status: "confirmed", stay_status: "checked_in", check_in_date: checkInDay(0) }), // already checked in
    ];
    const counts: Record<ReservationFilterKey, number> = { pending: 1, contacted: 0, confirmed: 3, closed: 0, all: 5 };
    const stats = buildStats(reservations, counts, today);
    expect(stats.upcomingCheckins).toBe(2); // r1 and r2 are within 4 days, confirmed, not_arrived
  });
});
