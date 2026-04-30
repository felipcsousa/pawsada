/**
 * Query key factories for the reservations domain.
 *
 * Centralizes key construction so consumers and invalidation sites
 * reference the same source of truth.
 *
 * Important semantics preserved:
 * - Exact keys (with all params) are used for queries and targeted invalidation.
 * - Broad prefix keys (without params) are used for cross-page cache invalidation.
 */
export const reservationKeys = {
  // ── Hotel-scoped reservations ──────────────────────────────

  /** Exact key for reservations in a date window */
  byHotelAndWindow: (
    hotelId: string | undefined,
    startDate: string,
    endDate: string,
  ) => ["hotel:reservations", hotelId, startDate, endDate] as const,

  /** Broad key – invalidates ALL reservation queries for any hotel/date */
  allByHotel: () => ["hotel:reservations"] as const,

  /** Exact key for the availability sub-window */
  availabilityByHotelAndWindow: (
    hotelId: string | undefined,
    startDate: string,
    endDate: string,
  ) => ["hotel:reservations-availability", hotelId, startDate, endDate] as const,

  // ── Today-scoped queries ───────────────────────────────────

  /** Exact key for today's reservations */
  todayReservations: (
    hotelId: string | undefined,
    startDate: string,
    endDate: string,
  ) => ["today:reservations", hotelId, startDate, endDate] as const,

  /** Broad key – invalidates ALL today:reservations queries */
  allTodayReservations: () => ["today:reservations"] as const,

  /** Exact key for today's activity feed */
  todayActivity: (
    hotelId: string | undefined,
    sinceIso: string,
  ) => ["today:activity", hotelId, sinceIso] as const,

  /** Broad key – invalidates ALL today:activity queries */
  allTodayActivity: () => ["today:activity"] as const,

  // ── Calendar-scoped queries ────────────────────────────────

  /** Exact key for calendar reservations */
  calendarByHotelAndMonth: (
    hotelId: string | undefined,
    startDate: string,
    endDate: string,
  ) => ["calendar:reservations", hotelId, startDate, endDate] as const,

  /** Broad key – invalidates ALL calendar:reservations queries */
  allCalendarReservations: () => ["calendar:reservations"] as const,

  // ── Single-reservation scoped ──────────────────────────────

  /** Exact key for a single reservation's events */
  eventsById: (reservationId: string) => ["reservation:events", reservationId] as const,
} as const;
