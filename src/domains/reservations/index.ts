// ── Repositories (Supabase wiring) ──────────────────────────────────────────
export {
  type ReservationRecord,
  type ReservationEventRecord,
  type ReservationStatus,
  type ReservationStayStatus,
  type HotelActivityEvent,
  type ReservationPetDetail,
  type ReservationInput,
  type ReservationFilter,
  type ReservationStayUpdateInput,
  createReservation,
  fetchReservations,
  fetchReservationEvents,
  fetchHotelActivity,
  updateReservationStatus,
  updateReservationStay,
} from "@/domains/reservations/repositories/reservations";

export {
  linkPetsToReservation,
} from "@/domains/reservations/repositories/reservationPets";

// ── Query keys & invalidation ───────────────────────────────────────────────
export { reservationKeys } from "@/domains/reservations/queryKeys";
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

// ── Schemas ─────────────────────────────────────────────────────────────────
export {
  internalReservationSchema,
  publicReservationSchema,
} from "@/domains/reservations/schemas/reservationSchemas";

// ── Services ────────────────────────────────────────────────────────────────
export {
  getAvailabilityWindow,
  DEFAULT_CAPACITY_HORIZON_DAYS,
} from "@/domains/reservations/services/availabilityWindow";

export {
  buildReservationWindow,
  buildReservationWindowFromOffsets,
  areReservationWindowsEqual,
  DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
  DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
  MAX_RESERVATION_WINDOW_DAYS,
  type ReservationWindow,
} from "@/domains/reservations/services/reservationWindow";

export {
  assertValidStayTransition,
} from "@/domains/reservations/services/stayStatusMachine";

export {
  type WingAvailabilityPayload,
  type AllocationResult,
  determineAllocation,
  getAllocationValidationMessage,
  deriveSpeciesOptions,
  buildNightRange,
  addDaysISO,
} from "@/domains/reservations/services/newReservationHelpers";

export {
  type AvailabilityReservation,
  buildAvailabilityPayloads,
} from "@/domains/reservations/buildAvailabilityPayloads";

export {
  wingPricingFingerprint,
  hasMultiplePricingConfigs,
} from "@/domains/reservations/services/pricingFingerprint";

export {
  type WingReservationSnapshot,
  fetchWingReservations,
  assertWingAvailability,
  isRangeBlocked,
} from "@/domains/reservations/services/reservationValidation";

export {
  validateCheckoutExtension,
} from "@/domains/reservations/services/checkoutValidation";

export {
  createCapacityContext,
  buildWingCalendar,
  calculateStayQuote,
  wingSupportsRequest,
  type CapacityStatus,
  type WingAvailabilityDay,
  type CapacityContext,
  type StayQuote,
} from "@/domains/reservations/services/capacityEngine";

export {
  processReservationCreation,
  type ReservationCreationPayload,
  type ReservationCreationResult,
  type ReservationAssignmentInput,
} from "@/domains/reservations/services/createReservationFlow";

// ── Messaging ───────────────────────────────────────────────────────────────
export {
  type MessageTemplateId,
  type MessageTemplate,
  MESSAGE_TEMPLATES,
  getTemplateById,
  getTemplatesForReservation,
} from "@/domains/reservations/messaging/templates";

export {
  type MessageContext,
  buildMessageContext,
} from "@/domains/reservations/messaging/context";

export {
  renderMessage,
} from "@/domains/reservations/messaging/renderer";

export {
  buildWhatsAppUrl,
} from "@/domains/reservations/messaging/whatsapp";

// ── Signature consent ───────────────────────────────────────────────────────
export {
  SIGNATURE_CONSENT_TEXT,
  SIGNATURE_CONSENT_VERSION,
} from "@/domains/reservations/signature-consent";

// ── Batch stay updates ──────────────────────────────────────────────────────
export {
  batchUpdateStays,
  type BatchStayUpdateItem,
} from "@/domains/reservations/stayBatch";
