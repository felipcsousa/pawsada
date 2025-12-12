import { useContext } from "react";
import { OnboardingStatusContext } from "@/contexts/OnboardingStatusContext";

export const useOnboardingStatus = () => {
  const context = useContext(OnboardingStatusContext);
  if (!context) {
    throw new Error("useOnboardingStatus deve ser usado dentro de OnboardingStatusProvider");
  }
  return context;
};
