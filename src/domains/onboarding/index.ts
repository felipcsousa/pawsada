export {
  useOnboardingAutosave,
} from "@/hooks/useOnboardingAutosave";

export {
  useOnboardingStatus,
} from "@/hooks/useOnboardingStatus";

export {
  useOnboardingStore,
} from "@/hooks/useOnboardingStore";

export {
  OnboardingStatusContext as OnboardingStatusContext,
  OnboardingStatusProvider,
} from "@/contexts/OnboardingStatusContext";

export {
  step1Schema,
  step2Schema,
  step3Schema,
  type Step1Data,
  type Step2Data,
  type Step3Data,
} from "@/lib/schemas/onboardingSchemas";
