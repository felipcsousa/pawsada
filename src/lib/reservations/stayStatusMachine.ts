/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export { assertValidStayTransition } from "@/domains/reservations/services/stayStatusMachine";
