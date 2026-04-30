/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  internalReservationSchema,
  publicReservationSchema,
} from "@/domains/reservations/schemas/reservationSchemas";
