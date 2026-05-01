export {
  type BlockedPeriodRecord,
  type WingWithRelations,
  type WingRecord,
  type PricingTierRecord,
  type SpecialRateRecord,
  deleteWing,
  fetchWingsByHotel,
  upsertWing,
} from "@/domains/wings/repositories/wings";

export { wingKeys } from "@/domains/wings/queryKeys";
