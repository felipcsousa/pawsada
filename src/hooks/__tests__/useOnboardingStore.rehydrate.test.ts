import { act } from "@testing-library/react";
import { useOnboardingStore } from "../useOnboardingStore";

describe("useOnboardingStore rehydrate by owner", () => {
  beforeEach(() => {
    localStorage.clear();
    act(() => {
      useOnboardingStore.getState().resetOnboarding({ preserveOwnerId: false });
    });
  });

  it("restores the persisted draft for the synced owner", () => {
    localStorage.setItem(
      "onboarding-storage:user-restore",
      JSON.stringify({
        state: {
          ownerId: "user-restore",
          currentStep: 2,
          completedSteps: [1],
          step1Data: {
            hotelName: "Hotel Restore",
            address: {
              cep: "01001000",
              street: "Rua Restore",
              number: "10",
              neighborhood: "Centro",
              city: "Sao Paulo",
              state: "SP",
            },
            whatsapp: "11999999999",
            email: "restore@test.com",
            showWhatsappPublic: true,
            showEmailPublic: true,
            checkInTime: "14:00",
            checkOutTime: "12:00",
            showHoursPublic: true,
          },
          step2Data: null,
          step3Data: null,
          hotelId: null,
          slug: null,
          originalSlug: null,
          lastSavedAt: 123,
          lastSaveError: null,
        },
        version: 0,
      })
    );

    act(() => {
      useOnboardingStore.getState().syncOwner("user-restore");
    });

    const state = useOnboardingStore.getState();
    expect(state.ownerId).toBe("user-restore");
    expect(state.currentStep).toBe(2);
    expect(state.completedSteps).toEqual([1]);
    expect(state.step1Data?.hotelName).toBe("Hotel Restore");
    expect(state.step1Data?.whatsapp).toBe("11999999999");
    expect(state.step1Data?.email).toBe("restore@test.com");
  });

  it("fills legacy drafts without email and whatsapp with empty strings", () => {
    localStorage.setItem(
      "onboarding-storage:user-legacy",
      JSON.stringify({
        state: {
          ownerId: "user-legacy",
          currentStep: 1,
          completedSteps: [],
          step1Data: {
            hotelName: "Hotel Legacy",
            address: {
              cep: "01001000",
              street: "Rua Legacy",
              number: "10",
              neighborhood: "Centro",
              city: "Sao Paulo",
              state: "SP",
            },
            showWhatsappPublic: true,
            showEmailPublic: true,
            checkInTime: "14:00",
            checkOutTime: "12:00",
            showHoursPublic: true,
          },
        },
        version: 0,
      })
    );

    act(() => {
      useOnboardingStore.getState().syncOwner("user-legacy");
    });

    const state = useOnboardingStore.getState();
    expect(state.step1Data?.whatsapp).toBe("");
    expect(state.step1Data?.email).toBe("");
  });
});
