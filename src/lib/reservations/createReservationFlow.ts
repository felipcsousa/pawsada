/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  processReservationCreation,
  type ReservationCreationPayload,
  type ReservationCreationResult,
  type ReservationAssignmentInput,
} from "@/domains/reservations/services/createReservationFlow";
