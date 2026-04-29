import type { QueryClient } from "@tanstack/react-query";

/**
 * A single cache-invalidation target consumed by `invalidateReservationQueries`.
 */
export interface InvalidationTarget {
  queryKey: readonly unknown[];
}

/**
 * Invalidate a list of targets on the given QueryClient sequentially.
 *
 * Preserves the call-by-call semantics already used across pages so that
 * TanStack Query deduplication / batching behaviour is unchanged.
 */
export function invalidateReservationQueries(
  queryClient: QueryClient,
  targets: InvalidationTarget[],
): void {
  targets.forEach(({ queryKey }) => {
    queryClient.invalidateQueries({ queryKey });
  });
}

// ---------------------------------------------------------------------------
// Target builders – each returns a frozen snapshot of targets for a context.
// Callers pass explicit parameters so the helper never depends on component
// state directly, keeping it pure and easy to test.
// ---------------------------------------------------------------------------

/** Today page: base targets (no per-reservation events). */
export function todayBaseTargets(p: {
  hotelId: string | undefined;
  reservationRangeStart: string;
  reservationRangeEnd: string;
  activitySince: string;
}): InvalidationTarget[] {
  return [
    { queryKey: ["today:reservations", p.hotelId, p.reservationRangeStart, p.reservationRangeEnd] },
    { queryKey: ["hotel:reservations"] },
    { queryKey: ["today:activity", p.hotelId, p.activitySince] },
  ];
}

/** Today page: stay-success targets (base + per-reservation events). */
export function todayStayTargets(p: {
  hotelId: string | undefined;
  reservationRangeStart: string;
  reservationRangeEnd: string;
  activitySince: string;
  updatedReservationIds: (string | undefined)[];
}): InvalidationTarget[] {
  return [
    ...todayBaseTargets(p),
    ...p.updatedReservationIds
      .filter((id): id is string => Boolean(id))
      .map((id) => ({ queryKey: ["reservation:events", id] })),
  ];
}

/** Reservations page: full targets (single reservationId variant). */
export function reservationsFullTargets(p: {
  hotelId: string | undefined;
  startIso: string;
  endIso: string;
  availabilityStart: string;
  availabilityEnd: string;
  reservationId: string;
}): InvalidationTarget[] {
  return [
    { queryKey: ["hotel:reservations", p.hotelId, p.startIso, p.endIso] },
    { queryKey: ["hotel:reservations-availability", p.hotelId, p.availabilityStart, p.availabilityEnd] },
    { queryKey: ["today:reservations"] },
    { queryKey: ["today:activity"] },
    { queryKey: ["reservation:events", p.reservationId] },
  ];
}

/** Reservations page: stay-success targets (batch variant with per-reservation events). */
export function reservationsStayTargets(p: {
  hotelId: string | undefined;
  startIso: string;
  endIso: string;
  availabilityStart: string;
  availabilityEnd: string;
  updatedReservationIds: (string | undefined)[];
}): InvalidationTarget[] {
  return [
    { queryKey: ["hotel:reservations", p.hotelId, p.startIso, p.endIso] },
    { queryKey: ["hotel:reservations-availability", p.hotelId, p.availabilityStart, p.availabilityEnd] },
    { queryKey: ["today:reservations"] },
    { queryKey: ["today:activity"] },
    ...p.updatedReservationIds
      .filter((id): id is string => Boolean(id))
      .map((id) => ({ queryKey: ["reservation:events", id] })),
  ];
}

/** Reservations page: create-only targets (reservations + availability, no events). */
export function reservationsCreateTargets(p: {
  hotelId: string | undefined;
  startIso: string;
  endIso: string;
  availabilityStart: string;
  availabilityEnd: string;
}): InvalidationTarget[] {
  return [
    { queryKey: ["hotel:reservations", p.hotelId, p.startIso, p.endIso] },
    { queryKey: ["hotel:reservations-availability", p.hotelId, p.availabilityStart, p.availabilityEnd] },
  ];
}

/** Calendar page: status targets (no per-reservation events). */
export function calendarStatusTargets(): InvalidationTarget[] {
  return [
    { queryKey: ["calendar:reservations"] },
    { queryKey: ["hotel:reservations"] },
    { queryKey: ["today:reservations"] },
    { queryKey: ["today:activity"] },
  ];
}

/** Calendar page: stay-success targets (status + per-reservation events). */
export function calendarStayTargets(p: {
  updatedReservationIds: (string | undefined)[];
}): InvalidationTarget[] {
  return [
    ...calendarStatusTargets(),
    ...p.updatedReservationIds
      .filter((id): id is string => Boolean(id))
      .map((id) => ({ queryKey: ["reservation:events", id] })),
  ];
}
