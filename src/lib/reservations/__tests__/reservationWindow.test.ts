import {
  DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
  DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
  MAX_RESERVATION_WINDOW_DAYS,
  buildReservationWindow,
  buildReservationWindowFromOffsets,
} from "../reservationWindow";

describe("reservationWindow", () => {
  const referenceDate = new Date(2024, 1, 1, 12, 0, 0);

  it("builds default window around today", () => {
    const result = buildReservationWindow({
      referenceDate,
      defaultPastDays: DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
      defaultFutureDays: DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
      maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
    });

    expect(result).toEqual({
      startIso: "2024-01-02",
      endIso: "2024-03-02",
    });
  });

  it("clamps ranges that exceed the max window", () => {
    const result = buildReservationWindow({
      startIso: "2024-01-01",
      endIso: "2024-06-01",
      referenceDate,
      maxRangeDays: 90,
    });

    expect(result.endIso).toBe("2024-03-31");
  });

  it("normalizes reversed dates", () => {
    const result = buildReservationWindow({
      startIso: "2024-03-10",
      endIso: "2024-02-01",
      referenceDate,
      maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
    });

    expect(result).toEqual({
      startIso: "2024-02-01",
      endIso: "2024-03-10",
    });
  });

  it("builds window from preset offsets", () => {
    const result = buildReservationWindowFromOffsets({
      referenceDate,
      pastDays: 7,
      futureDays: 30,
      maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
    });

    expect(result).toEqual({
      startIso: "2024-01-25",
      endIso: "2024-03-02",
    });
  });
});
