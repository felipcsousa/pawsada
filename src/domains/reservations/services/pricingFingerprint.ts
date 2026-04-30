import type { WingAvailabilityPayload } from "@/domains/reservations/services/newReservationHelpers";
import type { PricingTierRecord, SpecialRateRecord } from "@/lib/supabase/wings";

function stringifySorted(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value.map(stringifySorted).sort().join("|");
  }
  if (typeof value === "object") {
    return Object.keys(value)
      .sort()
      .filter((k) => !["wing_id", "id", "created_at", "updated_at"].includes(k))
      .map((k) => `${k}:${stringifySorted((value as Record<string, unknown>)[k])}`)
      .join(",");
  }
  return String(value);
}

export function wingPricingFingerprint(wing: WingAvailabilityPayload): string {
  const tiersKey = stringifySorted(wing.pricing_tiers ?? []);
  const ratesKey = stringifySorted(wing.special_rates ?? []);
  return [
    wing.pricing_strategy,
    wing.base_daily_rate,
    wing.price_per_pet,
    wing.additional_pet_rate ?? 0,
    tiersKey,
    ratesKey,
  ].join("|");
}

export function hasMultiplePricingConfigs(wings: WingAvailabilityPayload[]): boolean {
  if (wings.length <= 1) return false;
  const fingerprints = wings.map(wingPricingFingerprint);
  return new Set(fingerprints).size > 1;
}
