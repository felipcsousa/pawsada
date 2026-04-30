/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export type {
  MessageTemplateId,
  MessageTemplate,
} from "@/domains/reservations/messaging/templates";

export {
  MESSAGE_TEMPLATES,
  getTemplateById,
  getTemplatesForReservation,
} from "@/domains/reservations/messaging/templates";
