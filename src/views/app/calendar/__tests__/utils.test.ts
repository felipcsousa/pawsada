import { describe, it, expect } from "@jest/globals";
import { format } from "date-fns";
import {
  buildCalendarMonthModel,
  type BuildCalendarMonthModelParams,
} from "../utils";
import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";

describe("buildCalendarMonthModel", () => {
  const createReservation = (
    id: string,
    overrides: Partial<ReservationRecord> = {}
  ): ReservationRecord => ({
    id,
    hotel_id: "hotel-1",
    wing_id: "wing-1",
    allocation_group_id: null,
    status: "confirmed",
    source: "internal",
    check_in_date: "2026-03-15",
    check_out_date: "2026-03-18",
    check_in_window_start: null,
    check_in_window_end: null,
    check_out_window_start: null,
    check_out_window_end: null,
    pet_count: 2,
    pet_details: [],
    nightly_rate: 100,
    total_amount: 300,
    final_total_amount: null,
    tutor_name: "John Doe",
    tutor_whatsapp: "+5511999999999",
    tutor_email: null,
    tutor_id: null,
    notes: null,
    hold_expires_at: null,
    stay_status: null,
    actual_check_in_at: null,
    actual_check_out_at: null,
    checked_in_by: null,
    checked_out_by: null,
    check_in_note: null,
    check_out_note: null,
    no_show_note: null,
    last_status_changed_at: null,
    last_status_note: null,
    last_status_actor: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  });

  describe("grid construction", () => {
    it("should create a 42-day grid (6 weeks) for March 2026", () => {
      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations: [],
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.days).toHaveLength(42);
    });

    it("should create grid spanning from Sunday before start of month to Saturday after end of month", () => {
      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations: [],
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.days[0].isoDate).toBe("2026-03-01");
      expect(model.days[model.days.length - 1].isoDate).toBe("2026-04-11");
    });

    it("should identify current month days correctly", () => {
      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations: [],
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      const marchDays = model.days.filter((d) => d.isCurrentMonth);
      expect(marchDays).toHaveLength(31);

      const nonMarchDays = model.days.filter((d) => !d.isCurrentMonth);
      expect(nonMarchDays).toHaveLength(11);
    });

    it("should identify today correctly", () => {
      const now = new Date();
      const today = format(now, "yyyy-MM-dd");
      const params: BuildCalendarMonthModelParams = {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        reservations: [],
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      const todayDay = model.days.find((d) => d.isoDate === today);
      expect(todayDay?.isToday).toBe(true);

      const otherDays = model.days.filter((d) => d.isoDate !== today);
      expect(otherDays.every((d) => !d.isToday)).toBe(true);
    });

    it("should identify selected day correctly", () => {
      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations: [],
        selectedDate: "2026-03-15",
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      const selectedDay = model.days.find((d) => d.isoDate === "2026-03-15");
      expect(selectedDay?.isSelected).toBe(true);

      const otherDays = model.days.filter((d) => d.isoDate !== "2026-03-15");
      expect(otherDays.every((d) => !d.isSelected)).toBe(true);
    });

    it("should create dayMap with all days indexed by isoDate", () => {
      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations: [],
        selectedDate: "2026-03-15",
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(Object.keys(model.dayMap)).toHaveLength(42);
      expect(model.dayMap["2026-03-15"]).toBeDefined();
      expect(model.dayMap["2026-03-15"].dayNumber).toBe(15);
    });
  });

  describe("daily metrics calculation", () => {
    it("should count checkins on check_in_date", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { check_in_date: "2026-03-15", check_out_date: "2026-03-20" }),
        createReservation("r3", { check_in_date: "2026-03-16", check_out_date: "2026-03-19" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].checkins).toBe(2);
      expect(model.dayMap["2026-03-16"].checkins).toBe(1);
      expect(model.dayMap["2026-03-14"].checkins).toBe(0);
    });

    it("should count checkouts on check_out_date", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { check_in_date: "2026-03-10", check_out_date: "2026-03-15" }),
        createReservation("r2", { check_in_date: "2026-03-12", check_out_date: "2026-03-15" }),
        createReservation("r3", { check_in_date: "2026-03-14", check_out_date: "2026-03-16" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].checkouts).toBe(2);
      expect(model.dayMap["2026-03-16"].checkouts).toBe(1);
      expect(model.dayMap["2026-03-14"].checkouts).toBe(0);
    });

    it("should count inHousePets as sum of pet_count for reservations covering the day", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", {
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          pet_count: 2,
        }),
        createReservation("r2", {
          check_in_date: "2026-03-16",
          check_out_date: "2026-03-19",
          pet_count: 3,
        }),
        createReservation("r3", {
          check_in_date: "2026-03-14",
          check_out_date: "2026-03-15",
          pet_count: 1,
        }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-14"].inHousePets).toBe(1);
      expect(model.dayMap["2026-03-15"].inHousePets).toBe(2);
      expect(model.dayMap["2026-03-16"].inHousePets).toBe(5);
      expect(model.dayMap["2026-03-17"].inHousePets).toBe(5);
      expect(model.dayMap["2026-03-18"].inHousePets).toBe(3);
      expect(model.dayMap["2026-03-19"].inHousePets).toBe(0);
    });

    it("should count pendingCount for pending_owner_confirmation status", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", {
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          status: "pending_owner_confirmation",
        }),
        createReservation("r2", {
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          status: "confirmed",
        }),
        createReservation("r3", {
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          status: "pending_owner_confirmation",
        }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].pendingCount).toBe(2);
      expect(model.dayMap["2026-03-16"].pendingCount).toBe(2);
    });

    it("should include reservations covering the day (check_in_date <= day < check_out_date)", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { check_in_date: "2026-03-16", check_out_date: "2026-03-17" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].reservations).toHaveLength(1);
      expect(model.dayMap["2026-03-15"].reservations[0].id).toBe("r1");

      expect(model.dayMap["2026-03-16"].reservations).toHaveLength(2);
      expect(model.dayMap["2026-03-17"].reservations).toHaveLength(1);
      expect(model.dayMap["2026-03-18"].reservations).toHaveLength(0);
    });
  });

  describe("wing filter", () => {
    it("should filter reservations by wing when wingFilter is not 'all'", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { wing_id: "wing-a", check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { wing_id: "wing-b", check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r3", { wing_id: "wing-a", check_in_date: "2026-03-16", check_out_date: "2026-03-19" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "wing-a",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].reservations).toHaveLength(1);
      expect(model.dayMap["2026-03-15"].reservations[0].id).toBe("r1");
      expect(model.dayMap["2026-03-15"].checkins).toBe(1);

      // March 16 has both r1 (wing-a) and r3 (wing-a)
      expect(model.dayMap["2026-03-16"].reservations).toHaveLength(2);
      expect(model.dayMap["2026-03-16"].reservations.map((r: ReservationRecord) => r.id).sort()).toEqual(["r1", "r3"]);
    });

    it("should include all wings when wingFilter is 'all'", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { wing_id: "wing-a", check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { wing_id: "wing-b", check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].reservations).toHaveLength(2);
    });
  });

  describe("status filter", () => {
    it("should filter reservations by status when statusFilter is not 'all'", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { status: "confirmed" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { status: "pending_owner_confirmation" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r3", { status: "confirmed" as ReservationStatus, check_in_date: "2026-03-16", check_out_date: "2026-03-19" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "confirmed",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].reservations).toHaveLength(1);
      expect(model.dayMap["2026-03-15"].reservations[0].id).toBe("r1");

      // March 16 has both r1 (confirmed) and r3 (confirmed)
      expect(model.dayMap["2026-03-16"].reservations).toHaveLength(2);
      expect(model.dayMap["2026-03-16"].reservations.map((r: ReservationRecord) => r.id).sort()).toEqual(["r1", "r3"]);
    });

    it("should include all statuses when statusFilter is 'all'", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { status: "confirmed" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { status: "pending_owner_confirmation" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.dayMap["2026-03-15"].reservations).toHaveLength(2);
    });
  });

  describe("selected day reservations", () => {
    it("should return empty array when selectedDate is null", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: null,
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.selectedDayReservations).toHaveLength(0);
    });

    it("should return reservations filtered to the selected date", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { check_in_date: "2026-03-16", check_out_date: "2026-03-19" }),
        createReservation("r3", { check_in_date: "2026-03-14", check_out_date: "2026-03-15" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: "2026-03-16",
        wingFilter: "all",
        statusFilter: "all",
      };

      const model = buildCalendarMonthModel(params);

      // March 16 has both r1 and r2 (r3 ends on March 15, so it doesn't cover March 16)
      expect(model.selectedDayReservations).toHaveLength(2);
      expect(model.selectedDayReservations.map((r: ReservationRecord) => r.id).sort()).toEqual(["r1", "r2"]);
    });

    it("should apply wing and status filters to selectedDayReservations", () => {
      const reservations: ReservationRecord[] = [
        createReservation("r1", { wing_id: "wing-a", status: "confirmed" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r2", { wing_id: "wing-b", status: "confirmed" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
        createReservation("r3", { wing_id: "wing-a", status: "pending_owner_confirmation" as ReservationStatus, check_in_date: "2026-03-15", check_out_date: "2026-03-18" }),
      ];

      const params: BuildCalendarMonthModelParams = {
        year: 2026,
        month: 3,
        reservations,
        selectedDate: "2026-03-15",
        wingFilter: "wing-a",
        statusFilter: "confirmed",
      };

      const model = buildCalendarMonthModel(params);

      expect(model.selectedDayReservations).toHaveLength(1);
      expect(model.selectedDayReservations[0].id).toBe("r1");
    });
  });
});

describe("actionable reservations calculation", () => {
  const createReservation = (
    id: string,
    overrides: Partial<ReservationRecord> = {}
  ): ReservationRecord => ({
    id,
    hotel_id: "hotel-1",
    wing_id: "wing-1",
    allocation_group_id: null,
    status: "confirmed",
    source: "internal",
    check_in_date: "2026-03-15",
    check_out_date: "2026-03-18",
    check_in_window_start: null,
    check_in_window_end: null,
    check_out_window_start: null,
    check_out_window_end: null,
    pet_count: 2,
    pet_details: [],
    nightly_rate: 100,
    total_amount: 300,
    final_total_amount: null,
    tutor_name: "John Doe",
    tutor_whatsapp: "+5511999999999",
    tutor_email: null,
    tutor_id: null,
    notes: null,
    hold_expires_at: null,
    stay_status: null,
    actual_check_in_at: null,
    actual_check_out_at: null,
    checked_in_by: null,
    checked_out_by: null,
    check_in_note: null,
    check_out_note: null,
    no_show_note: null,
    last_status_changed_at: null,
    last_status_note: null,
    last_status_actor: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  });

  it("calculates totalActionableCount for day with pending confirmations", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "pending_owner_confirmation" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];
    
    expect(day.totalActionableCount).toBe(1);
    expect(day.primaryActionType).toBe("pending");
  });

  it("calculates primaryActionType priority: pending > checkin > checkout", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
        createReservation("res-2", {
          status: "pending_owner_confirmation" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];
    
    expect(day.primaryActionType).toBe("pending");
    expect(day.totalActionableCount).toBe(2);
  });

  it("returns zero actionable count when no actions available", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "declined" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];
    
    expect(day.totalActionableCount).toBe(0);
    expect(day.primaryActionType).toBeNull();
  });

  it("calculates checkin as primary when no pending", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];
    
    expect(day.primaryActionType).toBe("checkin");
    expect(day.totalActionableCount).toBe(1);
  });

  it("calculates checkout as primary when no pending or checkin", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-08",
          check_out_date: "2026-03-10",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];
    
    expect(day.primaryActionType).toBe("checkout");
    expect(day.totalActionableCount).toBe(1);
  });

  it("calculates completedActionsCount for check-in completed on day", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:30:00Z",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.completedActionsCount).toBe(1);
    expect(day.hasHistoricalActivity).toBe(true);
    expect(day.totalActionableCount).toBe(0); // No pending actions
  });

  it("calculates completedActionsCount for check-out completed on day", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_out",
          check_in_date: "2026-03-08",
          check_out_date: "2026-03-10",
          actual_check_in_at: "2026-03-08T10:00:00Z",
          actual_check_out_at: "2026-03-10T14:00:00Z",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.completedActionsCount).toBe(1);
    expect(day.hasHistoricalActivity).toBe(true);
  });

  it("calculates completedActionsCount for status change on day (owner_contacted)", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "owner_contacted" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          last_status_changed_at: "2026-03-10T09:00:00Z",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.completedActionsCount).toBe(1);
    expect(day.hasHistoricalActivity).toBe(true);
    expect(day.totalActionableCount).toBe(1); // owner_contacted is still pending action
    expect(day.primaryActionType).toBe("pending");
  });

  it("handles day with both pending and completed actions", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:30:00Z",
        }),
        createReservation("res-2", {
          status: "confirmed" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.completedActionsCount).toBe(1); // res-1 check-in completed
    expect(day.hasHistoricalActivity).toBe(true);
    expect(day.totalActionableCount).toBe(1); // res-2 still needs check-in
    expect(day.primaryActionType).toBe("checkin");
  });

  it("calculates no historical activity when no actions completed on day", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.completedActionsCount).toBe(0);
    expect(day.hasHistoricalActivity).toBe(false);
    expect(day.totalActionableCount).toBe(1); // Has pending check-in
  });

  it("treats owner_contacted as pending priority", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "owner_contacted" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-12",
        }),
      ],
      selectedDate: null,
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.primaryActionType).toBe("pending");
    expect(day.totalActionableCount).toBe(1);
  });

  it("calculates activity reservations for day with completed check-in", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:30:00Z",
        }),
      ],
      selectedDate: "2026-03-10",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    // Day should have activity reservations even though it covers the day
    expect(day.activityReservations).toHaveLength(1);
    expect(day.totalActivityCount).toBe(1);

    // selectedDayReservations should include activity reservations
    expect(model.selectedDayReservations).toHaveLength(1);
  });

  it("calculates activity reservations for day with completed check-out", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_out",
          check_in_date: "2026-03-08",
          check_out_date: "2026-03-10",
          actual_check_in_at: "2026-03-08T10:00:00Z",
          actual_check_out_at: "2026-03-10T14:00:00Z",
        }),
      ],
      selectedDate: "2026-03-10",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    expect(day.activityReservations).toHaveLength(1);
    expect(day.totalActivityCount).toBe(1);
    expect(model.selectedDayReservations).toHaveLength(1);
  });

  it("includes both coverage and activity reservations without duplication", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:30:00Z",
        }),
      ],
      selectedDate: "2026-03-10",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);

    // Should have the reservation once, not duplicated
    expect(model.selectedDayReservations).toHaveLength(1);
    expect(model.selectedDayReservations[0].id).toBe("res-1");
  });

  it("calculates activity reservations for status change on day", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "owner_contacted" as ReservationStatus,
          stay_status: "not_arrived",
          check_in_date: "2026-03-15",
          check_out_date: "2026-03-18",
          last_status_changed_at: "2026-03-10T09:00:00Z",
        }),
      ],
      selectedDate: "2026-03-10",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const day = model.dayMap["2026-03-10"];

    // Status change happened on day 10, should be in activity reservations
    expect(day.activityReservations).toHaveLength(1);
    expect(day.totalActivityCount).toBe(1);
  });

  it("includes pending checkout reservations in selectedDayReservations for checkout day", () => {
    // Reservation: check_in=2026-03-10, check_out=2026-03-15, confirmed, checked_in
    // On March 15 (checkout day), this reservation is NOT in dayReservations
    // because reservationCoversDay uses checkIn <= day < checkOut (exclusive).
    // It should still appear in selectedDayReservations since checkout is pending.
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:00:00Z",
        }),
      ],
      selectedDate: "2026-03-15",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);
    const checkoutDay = model.dayMap["2026-03-15"];

    // The reservation should NOT be in dayReservations (checkout day is exclusive)
    expect(checkoutDay.reservations).toHaveLength(0);

    // But it SHOULD appear in selectedDayReservations because it needs checkout
    expect(model.selectedDayReservations).toHaveLength(1);
    expect(model.selectedDayReservations[0].id).toBe("res-1");
  });

  it("does not duplicate pending checkout reservation already in activityReservations", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_in",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:00:00Z",
          last_status_changed_at: "2026-03-15T08:00:00Z",
        }),
      ],
      selectedDate: "2026-03-15",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);

    // Should appear only once even though it matches both checkout and activity criteria
    expect(model.selectedDayReservations).toHaveLength(1);
    expect(model.selectedDayReservations[0].id).toBe("res-1");
  });

  it("does not include already-checked-out reservations as pending checkout", () => {
    const params: BuildCalendarMonthModelParams = {
      year: 2026,
      month: 3,
      reservations: [
        createReservation("res-1", {
          status: "confirmed" as ReservationStatus,
          stay_status: "checked_out",
          check_in_date: "2026-03-10",
          check_out_date: "2026-03-15",
          actual_check_in_at: "2026-03-10T10:00:00Z",
          actual_check_out_at: "2026-03-15T14:00:00Z",
        }),
      ],
      selectedDate: "2026-03-15",
      wingFilter: "all",
      statusFilter: "all",
    };

    const model = buildCalendarMonthModel(params);

    // Already checked out — appears only via activityReservations, NOT as pending checkout
    expect(model.selectedDayReservations).toHaveLength(1);
    expect(model.selectedDayReservations[0].id).toBe("res-1");
  });
});
