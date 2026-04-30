import { buildAvailabilityPayloads } from "./buildAvailabilityPayloads";
import { buildWingCalendar } from "@/lib/capacity/capacityEngine";

// Mock the capacity engine to keep tests focused on buildAvailabilityPayloads logic
jest.mock("@/lib/capacity/capacityEngine", () => ({
  buildWingCalendar: jest.fn(),
  createCapacityContext: jest.fn(),
}));

const mockBuildWingCalendar = buildWingCalendar as jest.Mock;

function makeWing(overrides = {}): import("@/lib/supabase/wings").WingWithRelations {
  return {
    id: "wing-1",
    name: "Wing One",
    hotel_id: "hotel-1",
    max_pets: 5,
    capacity_control: true,
    sharing_policy: "mixed",
    allowed_species: ["dog", "cat"],
    price_per_pet: 100,
    base_daily_rate: null,
    additional_pet_rate: null,
    pricing_strategy: "per_pet",
    blocked_periods: [],
    created_at: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeReservation(overrides: { id: string; wing_id: string } = { id: "res-1", wing_id: "wing-1" }): import("@/lib/capacity/capacityEngine").AvailabilityReservation {
  return {
    id: overrides.id,
    wing_id: overrides.wing_id,
    check_in_date: "2026-04-20",
    check_out_date: "2026-04-23",
    pet_count: 2,
    status: "confirmed",
    hold_expires_at: null,
    ...overrides,
  };
}

function mockCalendar(days: import("@/lib/capacity/capacityEngine").WingAvailabilityDay[]) {
  mockBuildWingCalendar.mockReturnValue(days);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("buildAvailabilityPayloads", () => {
  describe("edge cases", () => {
    it("returns empty array when wings is empty", () => {
      const result = buildAvailabilityPayloads({
        wings: [],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });
      expect(result).toEqual([]);
    });

    it("does not call buildWingCalendar when wings is empty", () => {
      buildAvailabilityPayloads({
        wings: [],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });
      expect(mockBuildWingCalendar).not.toHaveBeenCalled();
    });
  });

  describe("reservation grouping by wing", () => {
    it("passes only matching reservations to each wing's buildWingCalendar", () => {
      const wing1 = makeWing({ id: "wing-1" });
      const wing2 = makeWing({ id: "wing-2" });

      const resWing1 = makeReservation({ id: "res-1", wing_id: "wing-1" });
      const resWing2 = makeReservation({ id: "res-2", wing_id: "wing-2" });

      mockCalendar([]);
      buildAvailabilityPayloads({
        wings: [wing1, wing2],
        reservations: [resWing1, resWing2],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });

      const calls = mockBuildWingCalendar.mock.calls;
      expect(calls.length).toBe(2);

      // Wing 1 gets only its reservation
      expect(calls[0][0].reservations).toContainEqual(
        expect.objectContaining({ id: "res-1" }),
      );
      expect(calls[0][0].reservations).not.toContainEqual(
        expect.objectContaining({ id: "res-2" }),
      );

      // Wing 2 gets only its reservation
      expect(calls[1][0].reservations).toContainEqual(
        expect.objectContaining({ id: "res-2" }),
      );
      expect(calls[1][0].reservations).not.toContainEqual(
        expect.objectContaining({ id: "res-1" }),
      );
    });

    it("passes empty array for wings with no reservations", () => {
      const wing = makeWing({ id: "wing-no-res" });
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [makeReservation({ id: "res-other", wing_id: "wing-other" })],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });

      expect(mockBuildWingCalendar.mock.calls[0][0].reservations).toEqual([]);
    });

    it("skips reservations with no wing_id", () => {
      const wing = makeWing({ id: "wing-1" });
      const orphanRes = makeReservation({ id: "res-orphan", wing_id: "" as any });
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [orphanRes],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });

      expect(mockBuildWingCalendar.mock.calls[0][0].reservations).toEqual([]);
    });
  });

  describe("output structure", () => {
    it("returns one payload per wing preserving all wing properties", () => {
      const wing = makeWing({ id: "wing-1", name: "Premium Suite" });
      const calendar = [
        { date: "2026-04-20", status: "available" as const, remainingPets: 5, reservedPets: 0, hardReservedPets: 0, softReservedPets: 0, occupancyPercent: 0 },
      ];
      mockCalendar(calendar);

      const result = buildAvailabilityPayloads({
        wings: [wing],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-20",
        alertThreshold: 80,
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: "wing-1",
        name: "Premium Suite",
        availability: calendar,
      });
    });

    it("preserves wing order from input", () => {
      const wingA = makeWing({ id: "wing-a" });
      const wingB = makeWing({ id: "wing-b" });
      mockCalendar([]);

      const result = buildAvailabilityPayloads({
        wings: [wingA, wingB],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });

      expect(result[0].id).toBe("wing-a");
      expect(result[1].id).toBe("wing-b");
    });
  });

  describe("buildWingCalendar call arguments", () => {
    it("forwards alertThreshold", () => {
      const wing = makeWing();
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 60,
      });

      expect(mockBuildWingCalendar.mock.calls[0][0].alertThreshold).toBe(60);
    });

    it("forwards blockedPeriods from wing", () => {
      const blockedPeriods = [{ id: "bp-1", start_date: "2026-04-22", end_date: "2026-04-23", reason: "Manutenção", created_at: "", hotel_id: "", wing_id: "" }];
      const wing = makeWing({ blocked_periods: blockedPeriods });
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-25",
        alertThreshold: 80,
      });

      expect(mockBuildWingCalendar.mock.calls[0][0].blockedPeriods).toBe(blockedPeriods);
    });

    it("forwards date range", () => {
      const wing = makeWing();
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [],
        startDate: "2026-05-01",
        endDate: "2026-05-10",
        alertThreshold: 80,
      });

      const call = mockBuildWingCalendar.mock.calls[0][0];
      expect(call.startDate).toBe("2026-05-01");
      expect(call.endDate).toBe("2026-05-10");
    });

    it("forwards optional context when provided", () => {
      const wing = makeWing();
      const context = { intervalDates: ["2026-04-20"], dateToIndex: new Map(), startDate: "2026-04-20", endDate: "2026-04-20" };
      mockCalendar([]);

      buildAvailabilityPayloads({
        wings: [wing],
        reservations: [],
        startDate: "2026-04-20",
        endDate: "2026-04-20",
        alertThreshold: 80,
        context,
      });

      expect(mockBuildWingCalendar.mock.calls[0][0].context).toBe(context);
    });
  });

  describe("parity: output of the helper is identical regardless of caller", () => {
    it("given same inputs, all wings produce the same calendar shape", () => {
      const wing = makeWing({ id: "wing-1" });
      const res = makeReservation({ id: "res-1", wing_id: "wing-1" });

      const expectedCalendar = [
        { date: "2026-04-20", status: "available" as const, remainingPets: 5, reservedPets: 0, hardReservedPets: 0, softReservedPets: 0, occupancyPercent: 0, blockedReason: null },
        { date: "2026-04-21", status: "full" as const, remainingPets: 0, reservedPets: 5, hardReservedPets: 5, softReservedPets: 0, occupancyPercent: 100, blockedReason: null },
      ];
      mockCalendar(expectedCalendar);

      const result = buildAvailabilityPayloads({
        wings: [wing],
        reservations: [res],
        startDate: "2026-04-20",
        endDate: "2026-04-21",
        alertThreshold: 80,
      });

      expect(result[0].availability).toEqual(expectedCalendar);
    });
  });
});