import { useOnboardingStore } from "../useOnboardingStore";

describe("useOnboardingStore user-scoping", () => {
  beforeEach(() => {
    localStorage.clear();
    useOnboardingStore.setState({
      ownerId: null,
      step1Data: null,
      step2Data: null,
      step3Data: null,
      currentStep: 1,
      completedSteps: [],
      hotelId: null,
      slug: null,
      originalSlug: null,
      lastSavedAt: null,
      lastSaveError: null,
    });
  });

  it("includes ownerId in the persisted storage key when ownerId is set", () => {
    const store = useOnboardingStore.getState();
    store.syncOwner("user-abc");
    useOnboardingStore.getState().updateStep1Data({
      hotelName: "Test Hotel",
      address: { cep: "01001000", street: "Rua Test", number: "1", neighborhood: "Centro", city: "São Paulo", state: "SP", complement: undefined },
      whatsapp: "11999999999",
      showWhatsappPublic: true,
      email: "test@test.com",
      showEmailPublic: true,
      checkInTime: "14:00",
      checkOutTime: "12:00",
      showHoursPublic: true,
    });

    const keys = Object.keys(localStorage);
    const onboardingKey = keys.find((k) => k.startsWith("onboarding-storage"));
    expect(onboardingKey).toBe("onboarding-storage:user-abc");
  });

  it("does not leave stale data when owner changes", () => {
    const store = useOnboardingStore.getState();
    store.syncOwner("user-a");
    useOnboardingStore.getState().updateStep1Data({
      hotelName: "Hotel A",
      address: { cep: "01001000", street: "Rua A", number: "1", neighborhood: "Centro", city: "SP", state: "SP", complement: undefined },
      whatsapp: "11111111111",
      showWhatsappPublic: true,
      email: "a@test.com",
      showEmailPublic: true,
      checkInTime: "14:00",
      checkOutTime: "12:00",
      showHoursPublic: true,
    });

    store.syncOwner("user-b");

    expect(useOnboardingStore.getState().step1Data).toBeNull();
    expect(useOnboardingStore.getState().ownerId).toBe("user-b");
  });

  it("clears all onboarding keys from localStorage on syncOwner(null)", () => {
    const store = useOnboardingStore.getState();
    store.syncOwner("user-x");
    useOnboardingStore.getState().updateStep1Data({
      hotelName: "Hotel X",
      address: { cep: "01001000", street: "Rua X", number: "1", neighborhood: "Centro", city: "SP", state: "SP", complement: undefined },
      whatsapp: "11111111111",
      showWhatsappPublic: true,
      email: "x@test.com",
      showEmailPublic: true,
      checkInTime: "14:00",
      checkOutTime: "12:00",
      showHoursPublic: true,
    });

    store.syncOwner(null);

    const keys = Object.keys(localStorage);
    const onboardingKeys = keys.filter((k) => k.startsWith("onboarding-storage"));
    expect(onboardingKeys).toHaveLength(0);
  });

  it("persists whatsapp and email for the same user draft", () => {
    const store = useOnboardingStore.getState();
    store.syncOwner("user-pii");
    useOnboardingStore.getState().updateStep1Data({
      hotelName: "PII Hotel",
      address: { cep: "01001000", street: "Rua PII", number: "1", neighborhood: "Centro", city: "SP", state: "SP", complement: undefined },
      whatsapp: "11999999999",
      showWhatsappPublic: true,
      email: "pii@test.com",
      showEmailPublic: true,
      checkInTime: "14:00",
      checkOutTime: "12:00",
      showHoursPublic: true,
    });

    const raw = localStorage.getItem("onboarding-storage:user-pii");
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);

    const step1 = parsed.state?.step1Data;
    expect(step1).toBeDefined();
    expect(step1.whatsapp).toBe("11999999999");
    expect(step1.email).toBe("pii@test.com");
  });
});
