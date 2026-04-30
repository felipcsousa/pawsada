/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  buildReservationWindow,
  buildReservationWindowFromOffsets,
  areReservationWindowsEqual,
  DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
  DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
  MAX_RESERVATION_WINDOW_DAYS,
  type ReservationWindow,
} from "@/domains/reservations/services/reservationWindow";
