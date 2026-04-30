/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export { getAvailabilityWindow, DEFAULT_CAPACITY_HORIZON_DAYS } from "@/domains/reservations/services/availabilityWindow";
