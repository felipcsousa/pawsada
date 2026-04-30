/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  type AvailabilityReservation,
  createCapacityContext,
  buildWingCalendar,
  calculateStayQuote,
  wingSupportsRequest,
  type CapacityStatus,
  type WingAvailabilityDay,
  type CapacityContext,
  type StayQuote,
} from "@/domains/reservations/services/capacityEngine";
