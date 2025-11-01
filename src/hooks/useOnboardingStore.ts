import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Step1Data, Step2Data, Step3Data } from '@/lib/schemas/onboardingSchemas';

interface OnboardingState {
  currentStep: 1 | 2 | 3;
  completedSteps: number[];
  
  step1Data: Step1Data | null;
  step2Data: Step2Data | null;
  step3Data: Step3Data | null;
  
  setCurrentStep: (step: 1 | 2 | 3) => void;
  markStepComplete: (step: number) => void;
  updateStep1Data: (data: Step1Data) => void;
  updateStep2Data: (data: Step2Data) => void;
  updateStep3Data: (data: Step3Data) => void;
  resetOnboarding: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      currentStep: 1,
      completedSteps: [],
      step1Data: null,
      step2Data: null,
      step3Data: null,
      
      setCurrentStep: (step) => set({ currentStep: step }),
      
      markStepComplete: (step) => 
        set((state) => ({
          completedSteps: [...new Set([...state.completedSteps, step])]
        })),
      
      updateStep1Data: (data) => set({ step1Data: data }),
      updateStep2Data: (data) => set({ step2Data: data }),
      updateStep3Data: (data) => set({ step3Data: data }),
      
      resetOnboarding: () => set({
        currentStep: 1,
        completedSteps: [],
        step1Data: null,
        step2Data: null,
        step3Data: null
      })
    }),
    {
      name: 'onboarding-storage',
    }
  )
);
