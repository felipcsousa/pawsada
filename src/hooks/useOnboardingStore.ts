import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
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
  currentSubStep: 1 | 2;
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
  currentSubStep: 1,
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
  setCurrentSubStep: (subStep: 1 | 2) => void;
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

type PersistedOnboardingState = OnboardingDataState & {
  ownerId: string | null;
};

const STORAGE_PREFIX = "onboarding-storage";
const LEGACY_KEY = STORAGE_PREFIX;
const ANONYMOUS_KEY = `${STORAGE_PREFIX}:anonymous`;

function getStorageKey(ownerId: string | null): string {
  if (!ownerId) return ANONYMOUS_KEY;
  return `${STORAGE_PREFIX}:${ownerId}`;
}

let _ownerIdRef: string | null = null;

export function removeOnboardingKeys() {
  if (typeof window === "undefined") return;
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
}

function migrateLegacyKey(newKey: string) {
  if (typeof window === "undefined") return;
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy && !localStorage.getItem(newKey)) {
    localStorage.setItem(newKey, legacy);
    localStorage.removeItem(LEGACY_KEY);
  }
}

function normalizePersistedStep1Data(step1Data: Partial<Step1Data> | null | undefined): Step1Data | null {
  if (!step1Data) return null;

  return {
    whatsapp: "",
    email: "",
    ...step1Data,
  } as Step1Data;
}

function readPersistedOnboardingState(ownerId: string): PersistedOnboardingState | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem(getStorageKey(ownerId));
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as {
      state?: Partial<PersistedOnboardingState>;
    };

    if (!parsed.state) return null;

    return {
      ...createDefaultData(),
      ...parsed.state,
      ownerId,
      step1Data: normalizePersistedStep1Data(parsed.state.step1Data),
    };
  } catch {
    return null;
  }
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      ...createDefaultData(),
      ownerId: null,

      setCurrentStep: (step) => set({ currentStep: step, currentSubStep: 1 }),

      setCurrentSubStep: (subStep) => set({ currentSubStep: subStep }),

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
        set((state) => {
          const ownerId = options.preserveOwnerId === false ? null : state.ownerId;
          _ownerIdRef = ownerId;

          return {
            ...createDefaultData(),
            ownerId,
          };
        }),

      syncOwner: (userId) =>
        set((state) => {
          if (!userId) {
            removeOnboardingKeys();
            _ownerIdRef = null;
            return {
              ...createDefaultData(),
              ownerId: null,
            };
          }

          if (state.ownerId === userId) {
            return state;
          }

          const newKey = getStorageKey(userId);
          migrateLegacyKey(newKey);
          _ownerIdRef = userId;
          const persistedState = readPersistedOnboardingState(userId);

          if (persistedState) {
            return persistedState;
          }

          return {
            ...createDefaultData(),
            ownerId: userId,
          };
        }),

      hydrateFromServer: (hotel) =>
        set((state) => {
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
            completedSteps: hotel.is_published ? [1, 2, 3] : [],
          };
        }),

      clearSaveError: () => set({ lastSaveError: null }),
    }),
    {
      name: STORAGE_PREFIX,
      storage: createJSONStorage(() => ({
        getItem: (_name: string): string | null => {
          const key = _ownerIdRef ? getStorageKey(_ownerIdRef) : _name;
          if (typeof localStorage === "undefined") return null;
          return localStorage.getItem(key);
        },
        setItem: (_name: string, _value: string): void => {
          if (!_ownerIdRef) return;
          const key = getStorageKey(_ownerIdRef);
          if (typeof localStorage !== "undefined") localStorage.setItem(key, _value);
        },
        removeItem: (_name: string): void => {
          const key = _ownerIdRef ? getStorageKey(_ownerIdRef) : _name;
          if (typeof localStorage !== "undefined") localStorage.removeItem(key);
        },
      })),
      partialize: (state) => ({
        currentStep: state.currentStep,
        currentSubStep: state.currentSubStep,
        completedSteps: state.completedSteps,
        step1Data: state.step1Data,
        step2Data: state.step2Data,
        step3Data: state.step3Data,
        hotelId: state.hotelId,
        slug: state.slug,
        originalSlug: state.originalSlug,
        lastSavedAt: state.lastSavedAt,
        lastSaveError: state.lastSaveError,
        ownerId: state.ownerId,
      }),
    },
  ),
);
