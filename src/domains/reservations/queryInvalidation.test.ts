import { QueryClient } from "@tanstack/react-query";
import {
  invalidateReservationQueries,
  todayBaseTargets,
  todayStayTargets,
  reservationsFullTargets,
  reservationsStayTargets,
  reservationsCreateTargets,
  calendarStatusTargets,
  calendarStayTargets,
} from "./queryInvalidation";
import { reservationKeys } from "./queryKeys";

describe("queryInvalidation", () => {
  let queryClient: QueryClient;
  let invalidateSpy: jest.SpyInstance;

  beforeEach(() => {
    queryClient = new QueryClient();
    invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
  });

  afterEach(() => {
    invalidateSpy.mockRestore();
  });

  // -----------------------------------------------------------------------
  // Core invalidation function
  // -----------------------------------------------------------------------

  describe("invalidateReservationQueries", () => {
    it("calls invalidateQueries once per target sequentially", () => {
      const targets = [
        { queryKey: ["a"] },
        { queryKey: ["b", "c"] },
        { queryKey: ["d", 1, true] },
      ];

      invalidateReservationQueries(queryClient, targets);

      expect(invalidateSpy).toHaveBeenCalledTimes(3);
      expect(invalidateSpy).toHaveBeenNthCalledWith(1, { queryKey: ["a"] });
      expect(invalidateSpy).toHaveBeenNthCalledWith(2, { queryKey: ["b", "c"] });
      expect(invalidateSpy).toHaveBeenNthCalledWith(3, { queryKey: ["d", 1, true] });
    });

    it("handles empty targets array", () => {
      invalidateReservationQueries(queryClient, []);
      expect(invalidateSpy).not.toHaveBeenCalled();
    });
  });

  // -----------------------------------------------------------------------
  // Today page targets
  // -----------------------------------------------------------------------

  describe("todayBaseTargets", () => {
    it("returns exactly today:reservations, hotel:reservations, today:activity", () => {
      const targets = todayBaseTargets({
        hotelId: "h1",
        reservationRangeStart: "2025-01-06",
        reservationRangeEnd: "2025-01-20",
        activitySince: "2025-01-10T00:00:00Z",
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.todayReservations("h1", "2025-01-06", "2025-01-20") },
        { queryKey: reservationKeys.allByHotel() },
        { queryKey: reservationKeys.todayActivity("h1", "2025-01-10T00:00:00Z") },
      ]);
    });

    it("does NOT include reservation:events", () => {
      const targets = todayBaseTargets({
        hotelId: "h1",
        reservationRangeStart: "s",
        reservationRangeEnd: "e",
        activitySince: "a",
      });

      const hasEvents = targets.some((t) => t.queryKey[0] === "reservation:events");
      expect(hasEvents).toBe(false);
    });
  });

  describe("todayStayTargets", () => {
    it("includes base targets plus per-reservation events", () => {
      const targets = todayStayTargets({
        hotelId: "h1",
        reservationRangeStart: "s",
        reservationRangeEnd: "e",
        activitySince: "a",
        updatedReservationIds: ["r1", "r2", undefined],
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.todayReservations("h1", "s", "e") },
        { queryKey: reservationKeys.allByHotel() },
        { queryKey: reservationKeys.todayActivity("h1", "a") },
        { queryKey: reservationKeys.eventsById("r1") },
        { queryKey: reservationKeys.eventsById("r2") },
      ]);
    });

    it("filters out undefined ids", () => {
      const targets = todayStayTargets({
        hotelId: "h1",
        reservationRangeStart: "s",
        reservationRangeEnd: "e",
        activitySince: "a",
        updatedReservationIds: [undefined],
      });

      const hasEvents = targets.some((t) => t.queryKey[0] === "reservation:events");
      expect(hasEvents).toBe(false);
    });
  });

  // -----------------------------------------------------------------------
  // Reservations page targets
  // -----------------------------------------------------------------------

  describe("reservationsFullTargets", () => {
    it("returns all five targets including single reservation:events", () => {
      const targets = reservationsFullTargets({
        hotelId: "h1",
        startIso: "2025-01-01",
        endIso: "2025-01-31",
        availabilityStart: "2025-01-01",
        availabilityEnd: "2025-01-31",
        reservationId: "r1",
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.byHotelAndWindow("h1", "2025-01-01", "2025-01-31") },
        { queryKey: reservationKeys.availabilityByHotelAndWindow("h1", "2025-01-01", "2025-01-31") },
        { queryKey: reservationKeys.allTodayReservations() },
        { queryKey: reservationKeys.allTodayActivity() },
        { queryKey: reservationKeys.eventsById("r1") },
      ]);
    });
  });

  describe("reservationsStayTargets", () => {
    it("returns targets with batch reservation:events", () => {
      const targets = reservationsStayTargets({
        hotelId: "h1",
        startIso: "s",
        endIso: "e",
        availabilityStart: "as",
        availabilityEnd: "ae",
        updatedReservationIds: ["r1", "r2"],
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.byHotelAndWindow("h1", "s", "e") },
        { queryKey: reservationKeys.availabilityByHotelAndWindow("h1", "as", "ae") },
        { queryKey: reservationKeys.allTodayReservations() },
        { queryKey: reservationKeys.allTodayActivity() },
        { queryKey: reservationKeys.eventsById("r1") },
        { queryKey: reservationKeys.eventsById("r2") },
      ]);
    });
  });

  describe("reservationsCreateTargets", () => {
    it("returns ONLY hotel:reservations + availability (no events, no today)", () => {
      const targets = reservationsCreateTargets({
        hotelId: "h1",
        startIso: "s",
        endIso: "e",
        availabilityStart: "as",
        availabilityEnd: "ae",
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.byHotelAndWindow("h1", "s", "e") },
        { queryKey: reservationKeys.availabilityByHotelAndWindow("h1", "as", "ae") },
      ]);

      const hasToday = targets.some((t) => (t.queryKey[0] as string).startsWith("today:"));
      const hasEvents = targets.some((t) => t.queryKey[0] === "reservation:events");
      expect(hasToday).toBe(false);
      expect(hasEvents).toBe(false);
    });
  });

  // -----------------------------------------------------------------------
  // Calendar page targets
  // -----------------------------------------------------------------------

  describe("calendarStatusTargets", () => {
    it("returns calendar + hotel + today targets, NO reservation:events", () => {
      const targets = calendarStatusTargets();

      expect(targets).toEqual([
        { queryKey: reservationKeys.allCalendarReservations() },
        { queryKey: reservationKeys.allByHotel() },
        { queryKey: reservationKeys.allTodayReservations() },
        { queryKey: reservationKeys.allTodayActivity() },
      ]);

      const hasEvents = targets.some((t) => t.queryKey[0] === "reservation:events");
      expect(hasEvents).toBe(false);
    });
  });

  describe("calendarStayTargets", () => {
    it("returns status targets plus per-reservation events", () => {
      const targets = calendarStayTargets({
        updatedReservationIds: ["r1", undefined, "r3"],
      });

      expect(targets).toEqual([
        { queryKey: reservationKeys.allCalendarReservations() },
        { queryKey: reservationKeys.allByHotel() },
        { queryKey: reservationKeys.allTodayReservations() },
        { queryKey: reservationKeys.allTodayActivity() },
        { queryKey: reservationKeys.eventsById("r1") },
        { queryKey: reservationKeys.eventsById("r3") },
      ]);
    });
  });
});
