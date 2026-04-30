/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export type {
  ReservationRecord,
  ReservationEventRecord,
  ReservationStatus,
  ReservationStayStatus,
  HotelActivityEvent,
  ReservationPetDetail,
  ReservationInput,
  ReservationFilter,
  ReservationStayUpdateInput,
} from "@/domains/reservations/repositories/reservations";

export {
  createReservation,
  fetchReservations,
  fetchReservationEvents,
  fetchHotelActivity,
  updateReservationStatus,
  updateReservationStay,
} from "@/domains/reservations/repositories/reservations";
