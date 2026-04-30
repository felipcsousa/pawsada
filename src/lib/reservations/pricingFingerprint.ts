/**
 * Compatibility shim – re-exports from domain.
 * Consumers should migrate to import from "@/domains/reservations".
 */
export {
  wingPricingFingerprint,
  hasMultiplePricingConfigs,
} from "@/domains/reservations/services/pricingFingerprint";
