import { act } from "@testing-library/react";
import { useOnboardingStore } from "../useOnboardingStore";
import type { Step1Data } from "@/lib/schemas/onboardingSchemas";

const buildStep1Data = (): Step1Data => ({
  hotelName: "Hotel Teste",
  address: {
    cep: "12345678",
    street: "Rua Um",
    number: "10",
    complement: "Sala 1",
    neighborhood: "Centro",
    city: "São Paulo",
    state: "SP",
  },
  whatsapp: "11999999999",
  showWhatsappPublic: true,
  email: "teste@hotel.com",
  showEmailPublic: true,
  checkInTime: "14:00",
  checkOutTime: "12:00",
  showHoursPublic: true,
});

describe("useOnboardingStore", () => {
  beforeEach(() => {
    act(() => {
      useOnboardingStore.getState().resetOnboarding({ preserveOwnerId: false });
    });
  });

  it("resets onboarding data when syncing a different owner", () => {
    const sample = buildStep1Data();
    act(() => {
      useOnboardingStore.setState({
        ownerId: "user-a",
        currentStep: 3,
        slug: "hotel-a",
        step1Data: sample,
      });
    });

    act(() => {
      useOnboardingStore.getState().syncOwner("user-b");
    });

    const state = useOnboardingStore.getState();
    expect(state.ownerId).toBe("user-b");
    expect(state.currentStep).toBe(1);
    expect(state.slug).toBeNull();
    expect(state.step1Data).toBeNull();
  });

  it("keeps onboarding data when syncing the same owner", () => {
    const sample = buildStep1Data();
    act(() => {
      useOnboardingStore.setState({
        ownerId: "user-a",
        currentStep: 2,
        slug: "hotel-a",
        step1Data: sample,
      });
    });

    act(() => {
      useOnboardingStore.getState().syncOwner("user-a");
    });

    const state = useOnboardingStore.getState();
    expect(state.currentStep).toBe(2);
    expect(state.slug).toBe("hotel-a");
    expect(state.step1Data).toEqual(sample);
  });
});
