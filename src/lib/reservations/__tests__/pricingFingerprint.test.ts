import { wingPricingFingerprint, hasMultiplePricingConfigs } from "@/lib/reservations/pricingFingerprint";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

const mockWing = (overrides: Partial<WingAvailabilityPayload> = {}): WingAvailabilityPayload =>
  ({
    id: "wing-1",
    hotel_id: "hotel-1",
    name: "Ala Principal",
    description: null,
    allowed_species: ["dog"],
    max_pets: 5,
    sharing_policy: "mixed",
    pricing_strategy: "per_pet",
    base_daily_rate: 100,
    price_per_pet: 80,
    additional_pet_rate: null,
    max_pets_per_reservation: null,
    allow_mixed_tutors: true,
    notes: null,
    is_active: true,
    capacity_control: true,
    created_at: "2024-01-01T00:00:00.000Z",
    updated_at: "2024-01-01T00:00:00.000Z",
    pricing_tiers: [],
    special_rates: [],
    blocked_periods: [],
    availability: [],
    ...overrides,
  }) as WingAvailabilityPayload;

describe("wingPricingFingerprint", () => {
  it("produces identical fingerprints for wings with the same pricing config", () => {
    const wing1 = mockWing({ id: "wing-1", name: "Ala 1" });
    const wing2 = mockWing({ id: "wing-2", name: "Ala 2" });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });

  it("detects different pricing_strategy", () => {
    const wing1 = mockWing({ pricing_strategy: "per_pet" });
    const wing2 = mockWing({ pricing_strategy: "flat_rate" });
    expect(wingPricingFingerprint(wing1)).not.toBe(wingPricingFingerprint(wing2));
  });

  it("detects different base_daily_rate", () => {
    const wing1 = mockWing({ base_daily_rate: 100 });
    const wing2 = mockWing({ base_daily_rate: 200 });
    expect(wingPricingFingerprint(wing1)).not.toBe(wingPricingFingerprint(wing2));
  });

  it("detects different price_per_pet", () => {
    const wing1 = mockWing({ price_per_pet: 80 });
    const wing2 = mockWing({ price_per_pet: 120 });
    expect(wingPricingFingerprint(wing1)).not.toBe(wingPricingFingerprint(wing2));
  });

  it("detects different additional_pet_rate", () => {
    const wing1 = mockWing({ additional_pet_rate: null });
    const wing2 = mockWing({ additional_pet_rate: 20 });
    expect(wingPricingFingerprint(wing1)).not.toBe(wingPricingFingerprint(wing2));
  });

  it("is order-independent for pricing_tiers", () => {
    const wing1 = mockWing({
      pricing_tiers: [
        { id: "tier-1", wing_id: "wing-1", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01" },
        { id: "tier-2", wing_id: "wing-1", name: "High", min_pets: 3, max_pets: 5, discount_percent: 10, is_active: true, created_at: "2024-01-01" },
      ],
    });
    const wing2 = mockWing({
      pricing_tiers: [
        { id: "tier-2", wing_id: "wing-2", name: "High", min_pets: 3, max_pets: 5, discount_percent: 10, is_active: true, created_at: "2024-01-01" },
        { id: "tier-1", wing_id: "wing-2", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });

  it("normalizes pricing_tiers before sorting when volatile IDs differ", () => {
    const wing1 = mockWing({
      pricing_tiers: [
        { id: "tier-z", wing_id: "wing-1", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01" },
        { id: "tier-a", wing_id: "wing-1", name: "High", min_pets: 3, max_pets: 5, discount_percent: 10, is_active: true, created_at: "2024-01-01" },
      ],
    });
    const wing2 = mockWing({
      pricing_tiers: [
        { id: "tier-a", wing_id: "wing-2", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2025-03-15" },
        { id: "tier-z", wing_id: "wing-2", name: "High", min_pets: 3, max_pets: 5, discount_percent: 10, is_active: true, created_at: "2025-03-15" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });

  it("detects different pricing_tiers content", () => {
    const wing1 = mockWing({
      pricing_tiers: [
        { id: "tier-1", wing_id: "wing-1", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01" },
      ],
    });
    const wing2 = mockWing({
      pricing_tiers: [
        { id: "tier-1", wing_id: "wing-1", name: "Low", min_pets: 1, max_pets: 3, discount_percent: 5, is_active: true, created_at: "2024-01-01" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).not.toBe(wingPricingFingerprint(wing2));
  });

  it("ignores volatile fields (id, created_at, updated_at) in pricing_tiers", () => {
    const wing1 = mockWing({
      pricing_tiers: [
        { id: "tier-a", wing_id: "wing-1", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01", updated_at: "2024-06-01" },
      ],
    });
    const wing2 = mockWing({
      pricing_tiers: [
        { id: "tier-b", wing_id: "wing-2", name: "Low", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2025-03-15", updated_at: "2025-04-01" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });

  it("ignores volatile fields (id, created_at, updated_at) in special_rates", () => {
    const wing1 = mockWing({
      special_rates: [
        { id: "rate-a", wing_id: "wing-1", name: "Holiday", start_date: "2024-12-20", end_date: "2024-12-31", rate_type: "percentage", rate_value: 20, is_active: true, created_at: "2024-01-01", updated_at: "2024-06-01" },
      ],
    });
    const wing2 = mockWing({
      special_rates: [
        { id: "rate-b", wing_id: "wing-2", name: "Holiday", start_date: "2024-12-20", end_date: "2024-12-31", rate_type: "percentage", rate_value: 20, is_active: true, created_at: "2025-03-15", updated_at: "2025-04-01" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });

  it("is order-independent for special_rates", () => {
    const wing1 = mockWing({
      special_rates: [
        { id: "rate-1", wing_id: "wing-1", name: "Weekend", start_date: "2024-06-01", end_date: "2024-06-30", rate_type: "percentage", rate_value: 10, is_active: true, created_at: "2024-01-01" },
        { id: "rate-2", wing_id: "wing-1", name: "Holiday", start_date: "2024-12-20", end_date: "2024-12-31", rate_type: "percentage", rate_value: 20, is_active: true, created_at: "2024-01-01" },
      ],
    });
    const wing2 = mockWing({
      special_rates: [
        { id: "rate-2", wing_id: "wing-2", name: "Holiday", start_date: "2024-12-20", end_date: "2024-12-31", rate_type: "percentage", rate_value: 20, is_active: true, created_at: "2024-01-01" },
        { id: "rate-1", wing_id: "wing-2", name: "Weekend", start_date: "2024-06-01", end_date: "2024-06-30", rate_type: "percentage", rate_value: 10, is_active: true, created_at: "2024-01-01" },
      ],
    });
    expect(wingPricingFingerprint(wing1)).toBe(wingPricingFingerprint(wing2));
  });
});

describe("hasMultiplePricingConfigs", () => {
  it("returns false for single wing", () => {
    const wings = [mockWing()];
    expect(hasMultiplePricingConfigs(wings)).toBe(false);
  });

  it("returns false for two wings with identical pricing", () => {
    const wings = [mockWing({ id: "wing-1" }), mockWing({ id: "wing-2" })];
    expect(hasMultiplePricingConfigs(wings)).toBe(false);
  });

  it("returns true for two wings with different pricing_strategy", () => {
    const wings = [mockWing({ id: "wing-1", pricing_strategy: "per_pet" }), mockWing({ id: "wing-2", pricing_strategy: "flat_rate" })];
    expect(hasMultiplePricingConfigs(wings)).toBe(true);
  });

  it("returns true for wings with different tiers", () => {
    const wings = [
      mockWing({
        id: "wing-1",
        pricing_tiers: [{ id: "t1", wing_id: "wing-1", name: "T", min_pets: 1, max_pets: 2, discount_percent: 5, is_active: true, created_at: "2024-01-01" }],
      }),
      mockWing({ id: "wing-2", pricing_tiers: [] }),
    ];
    expect(hasMultiplePricingConfigs(wings)).toBe(true);
  });

  it("returns true for wings with different special_rates", () => {
    const wings = [
      mockWing({
        id: "wing-1",
        special_rates: [{ id: "r1", wing_id: "wing-1", name: "Wknd", start_date: "2024-06-01", end_date: "2024-06-30", rate_type: "percentage", rate_value: 10, is_active: true, created_at: "2024-01-01" }],
      }),
      mockWing({ id: "wing-2", special_rates: [] }),
    ];
    expect(hasMultiplePricingConfigs(wings)).toBe(true);
  });
});
