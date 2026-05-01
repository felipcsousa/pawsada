export {
  deleteWing,
  fetchWingsByHotel,
  upsertWing,
} from "@/domains/wings/repositories/wings";

export type {
  BlockedPeriodRecord,
  PricingTierRecord,
  SpecialRateRecord,
  WingInput,
  WingRecord,
  WingWithRelations,
} from "@/domains/wings/repositories/wings";
