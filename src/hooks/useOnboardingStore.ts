import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Step1Data, Step2Data, Step3Data } from "@/lib/schemas/onboardingSchemas";
import type { Tables } from "@/integrations/supabase/types";
import {
  mapHotelToStep1,
  mapHotelToStep2,
  mapHotelToStep3,
} from "@/lib/utils/onboardingMappers";

type HotelRecord = Tables<"hotels">;

interface OnboardingDataState {
  currentStep: 1 | 2 | 3;
  completedSteps: number[];

  step1Data: Step1Data | null;
  step2Data: Step2Data | null;
  step3Data: Step3Data | null;
  hotelId: string | null;
  slug: string | null;
  originalSlug: string | null;
  lastSavedAt: number | null;
  lastSaveError: string | null;
}

const createDefaultData = (): OnboardingDataState => ({
  currentStep: 1,
  completedSteps: [],
  step1Data: null,
  step2Data: null,
  step3Data: null,
  hotelId: null,
  slug: null,
  originalSlug: null,
  lastSavedAt: null,
  lastSaveError: null,
});

interface OnboardingState extends OnboardingDataState {
  ownerId: string | null;

  setCurrentStep: (step: 1 | 2 | 3) => void;
  markStepComplete: (step: number) => void;
  updateStep1Data: (data: Step1Data) => void;
  updateStep2Data: (data: Step2Data) => void;
  updateStep3Data: (data: Step3Data) => void;
  updateSlug: (slug: string) => void;
  setHotelMeta: (meta: { hotelId: string; slug: string; originalSlug: string }) => void;
  setLastSaveStatus: (timestamp: number, error?: string | null) => void;
  resetOnboarding: (options?: { preserveOwnerId?: boolean }) => void;
  syncOwner: (userId: string | null) => void;
  hydrateFromServer: (hotel: HotelRecord) => void;
  clearSaveError: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...createDefaultData(),
      ownerId: null,

      setCurrentStep: (step) => set({ currentStep: step }),

      markStepComplete: (step) =>
        set((state) => ({
          completedSteps: state.completedSteps.includes(step)
            ? state.completedSteps
            : [...state.completedSteps, step],
        })),

      updateStep1Data: (data) => set({ step1Data: data }),
      updateStep2Data: (data) => set({ step2Data: data }),
      updateStep3Data: (data) => set({ step3Data: data }),
      updateSlug: (slug) =>
        set((state) => ({
          slug,
          originalSlug: state.originalSlug ?? slug,
        })),
      setHotelMeta: (meta) =>
        set({
          hotelId: meta.hotelId,
          slug: meta.slug,
          originalSlug: meta.originalSlug,
        }),
      setLastSaveStatus: (timestamp, error = null) =>
        set({
          lastSavedAt: timestamp,
          lastSaveError: error ?? null,
        }),

      resetOnboarding: (options = {}) =>
        set((state) => ({
          ...createDefaultData(),
          ownerId: options.preserveOwnerId === false ? null : state.ownerId,
        })),

      syncOwner: (userId) =>
        set((state) => {
          if (!userId) {
            return {
              ...createDefaultData(),
              ownerId: null,
            };
          }

          if (state.ownerId === userId) {
            return state;
          }

          return {
            ...createDefaultData(),
            ownerId: userId,
          };
        }),

      hydrateFromServer: (hotel) =>
        set((state) => {
          // Only hydrate if store is empty (no step1 data)
          if (state.step1Data) return state;

          return {
            ...state,
            hotelId: hotel.id,
            slug: hotel.slug,
            originalSlug: hotel.original_slug,
            step1Data: mapHotelToStep1(hotel),
            step2Data: mapHotelToStep2(hotel),
            step3Data: mapHotelToStep3(hotel),
            lastSavedAt: hotel.updated_at ? new Date(hotel.updated_at).getTime() : null,
            lastSaveError: null,
            // Determine current step based on completeness
            completedSteps: hotel.is_published ? [1, 2, 3] : [],
          };
        }),

      clearSaveError: () => set({ lastSaveError: null }),
    }),
    {
      name: "onboarding-storage",
    },
  ),
);
