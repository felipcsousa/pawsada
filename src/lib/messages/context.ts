/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export type { MessageContext } from "@/domains/reservations/messaging/context";

export {
  buildMessageContext,
} from "@/domains/reservations/messaging/context";
