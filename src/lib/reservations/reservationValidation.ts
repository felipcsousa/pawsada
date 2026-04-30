/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  type ReservationStatus,
  type WingReservationSnapshot,
  fetchWingReservations,
  assertWingAvailability,
  isRangeBlocked,
} from "@/domains/reservations/services/reservationValidation";
