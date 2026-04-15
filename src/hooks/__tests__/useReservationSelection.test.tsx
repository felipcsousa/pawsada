import { renderHook, waitFor } from "@testing-library/react";
import { useReservationSelection } from "@/hooks/useReservationSelection";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

describe("useReservationSelection", () => {
  it("returns WING_SELECTION_REQUIRED when requireExplicitSelection is true but no wing is selected", async () => {
    const wing = {
      id: "wing-1",
      name: "Ala Controlada",
      capacity_control: true,
      max_pets: 5,
      max_pets_per_reservation: 2,
      sharing_policy: "mixed",
      allowed_species: ["dog"],
      pricing_strategy: "per_pet",
      base_daily_rate: 0,
      price_per_pet: 100,
      additional_pet_rate: null,
      special_rates: [],
      pricing_tiers: [],
      blocked_periods: [],
      availability: [
        {
          date: "2024-06-01",
          status: "available",
          reservedPets: 0,
          hardReservedPets: 0,
          softReservedPets: 0,
          remainingPets: 5,
          occupancyPercent: 0,
          blockedReason: null,
        },
      ],
    } as unknown as WingAvailabilityPayload;

    const { result } = renderHook(() =>
      useReservationSelection({
        wings: [wing],
        availabilityStart: "2024-06-01",
        availabilityEnd: "2024-06-30",
        initialPetCount: 3,
        requireExplicitSelection: true,
      }),
    );

    await waitFor(() => {
      expect(result.current.allocation.status).toBe("unavailable");
    });

    expect(result.current.allocation).toMatchObject({
      status: "unavailable",
      reason: "WING_SELECTION_REQUIRED",
    });
    expect(result.current.validationMessage).toBe("Selecione uma ala para continuar.");
  });

  it("blocks managed wings when petCount exceeds max_pets_per_reservation after explicit selection", async () => {
    const wing = {
      id: "wing-1",
      name: "Ala Controlada",
      capacity_control: true,
      max_pets: 5,
      max_pets_per_reservation: 2,
      sharing_policy: "mixed",
      allowed_species: ["dog"],
      pricing_strategy: "per_pet",
      base_daily_rate: 0,
      price_per_pet: 100,
      additional_pet_rate: null,
      special_rates: [],
      pricing_tiers: [],
      blocked_periods: [],
      availability: [
        {
          date: "2024-06-01",
          status: "available",
          reservedPets: 0,
          hardReservedPets: 0,
          softReservedPets: 0,
          remainingPets: 5,
          occupancyPercent: 0,
          blockedReason: null,
        },
      ],
    } as unknown as WingAvailabilityPayload;

    const { result } = renderHook(() =>
      useReservationSelection({
        wings: [wing],
        availabilityStart: "2024-06-01",
        availabilityEnd: "2024-06-30",
        initialPetCount: 1,
        requireExplicitSelection: true,
      }),
    );

    // Select wing manually
    result.current.setSelectedWingId("wing-1");

    await waitFor(() => {
      expect(result.current.selectedWingId).toBe("wing-1");
    });

    // Increase pet count beyond limit
    result.current.setPetCount(5);

    await waitFor(() => {
      expect(result.current.allocation.status).toBe("unavailable");
    });

    expect(result.current.validationMessage).toContain("Capacidade total para esta espécie é de 2 pet(s)");
  });
});
