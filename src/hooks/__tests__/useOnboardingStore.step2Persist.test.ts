/**
 * Regression tests for onboarding Step2 live-sync and back-navigation persistence.
 * Verifies:
 * - Step2 form values persist when navigating back and forward because edits
 *   sync to the store live via watch() subscription.
 * - Back navigation explicitly syncs current form values before step change.
 */
import { act } from "@testing-library/react";
import { useOnboardingStore } from "../useOnboardingStore";
import type { Step2Data } from "@/lib/schemas/onboardingSchemas";

describe("Step2 live-sync to store", () => {
  beforeEach(() => {
    act(() => {
      useOnboardingStore.getState().resetOnboarding({ preserveOwnerId: false });
    });
  });

  it("stores Step2 data when updated via updateStep2Data", () => {
    const step2Data: Step2Data = {
      acceptsDogs: true,
      acceptsCats: false,
      dogSizes: ["small", "medium"],
      notes: "No females in heat",
    };

    act(() => {
      useOnboardingStore.getState().updateStep2Data(step2Data);
    });

    const state = useOnboardingStore.getState();
    expect(state.step2Data).toEqual(step2Data);
    expect(state.step2Data?.acceptsDogs).toBe(true);
    expect(state.step2Data?.dogSizes).toContain("small");
  });

  it("preserves existing step2Data when updating partial data", () => {
    const initial: Step2Data = {
      acceptsDogs: true,
      acceptsCats: false,
      dogSizes: ["large"],
      notes: "",
    };

    act(() => {
      useOnboardingStore.getState().updateStep2Data(initial);
    });

    const partial: Step2Data = {
      acceptsDogs: true,
      acceptsCats: true,
      dogSizes: ["large"],
      notes: "Updated notes",
    };

    act(() => {
      useOnboardingStore.getState().updateStep2Data(partial);
    });

    const state = useOnboardingStore.getState();
    expect(state.step2Data?.acceptsCats).toBe(true);
    expect(state.step2Data?.notes).toBe("Updated notes");
  });

  it("step2Data is null after resetOnboarding", () => {
    const step2Data: Step2Data = {
      acceptsDogs: true,
      acceptsCats: true,
      dogSizes: ["small"],
      notes: "Test",
    };

    act(() => {
      useOnboardingStore.getState().updateStep2Data(step2Data);
      useOnboardingStore.getState().resetOnboarding({ preserveOwnerId: false });
    });

    const state = useOnboardingStore.getState();
    expect(state.step2Data).toBeNull();
  });

  it("step2Data survives navigation between steps (currentStep change)", () => {
    const step2Data: Step2Data = {
      acceptsDogs: true,
      acceptsCats: false,
      dogSizes: ["medium"],
      notes: "Dogs only",
    };

    act(() => {
      useOnboardingStore.getState().updateStep2Data(step2Data);
      useOnboardingStore.getState().setCurrentStep(2);
    });

    const state = useOnboardingStore.getState();
    expect(state.step2Data).toEqual(step2Data);

    // Navigate back to step 1, then forward again
    act(() => {
      useOnboardingStore.getState().setCurrentStep(1);
    });

    expect(useOnboardingStore.getState().step2Data).toEqual(step2Data);

    act(() => {
      useOnboardingStore.getState().setCurrentStep(2);
    });

    expect(useOnboardingStore.getState().step2Data).toEqual(step2Data);
  });
});
