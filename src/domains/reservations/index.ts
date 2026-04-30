export {
  type ReservationRecord,
  type ReservationStatus,
  type ReservationStayStatus,
  fetchHotelActivity,
  fetchReservations,
  updateReservationStatus,
  updateReservationStay,
} from "@/lib/supabase/reservations";

export { reservationKeys } from "@/domains/reservations/queryKeys";

// Server actions – import directly from "@/domains/reservations/actions" in consumers

export {
  type WingAvailabilityPayload,
  type AllocationResult,
  determineAllocation,
  getAllocationValidationMessage,
  deriveSpeciesOptions,
  buildNightRange,
  addDaysISO,
} from "@/lib/reservations/newReservationHelpers";

export {
  getAvailabilityWindow,
} from "@/lib/reservations/availabilityWindow";

export {
  createCapacityContext,
  buildWingCalendar,
} from "@/lib/capacity/capacityEngine";

export {
  internalReservationSchema,
  publicReservationSchema,
} from "@/lib/reservations/reservationSchemas";

export {
  processReservationCreation,
} from "@/lib/reservations/createReservationFlow";

export {
  assertValidStayTransition,
} from "@/lib/reservations/stayStatusMachine";

export {
  SIGNATURE_CONSENT_TEXT,
  SIGNATURE_CONSENT_VERSION,
} from "@/domains/reservations/signature-consent";

export {
  type InvalidationTarget,
  invalidateReservationQueries,
  todayBaseTargets,
  todayStayTargets,
  reservationsFullTargets,
  reservationsStayTargets,
  reservationsCreateTargets,
  calendarStatusTargets,
  calendarStayTargets,
} from "@/domains/reservations/queryInvalidation";
