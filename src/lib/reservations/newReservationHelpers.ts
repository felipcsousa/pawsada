/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  type WingAvailabilityPayload,
  type AllocationResult,
  determineAllocation,
  getAllocationValidationMessage,
  deriveSpeciesOptions,
  buildNightRange,
  addDaysISO,
} from "@/domains/reservations/services/newReservationHelpers";
