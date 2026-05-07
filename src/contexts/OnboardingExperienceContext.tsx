"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";

type OnboardingExperienceContextValue = {
  isModalOpen: boolean;
  openOnboardingModal: () => void;
  closeOnboardingModal: () => void;
  dismissOnboardingModal: () => void;
  isModalVariant: boolean;
};

const OnboardingExperienceContext = createContext<OnboardingExperienceContextValue | undefined>(undefined);

/**
 * Provides onboarding experience helpers.
 *
 * The modal/drawer auto-open behavior has been removed — /onboarding is now
 * the single setup home. The provider still exists so that existing consumers
 * (Onboarding.tsx, tests) can call openOnboardingModal / closeOnboardingModal
 * without crashing, but calling openOnboardingModal now navigates to /onboarding.
 */
export function OnboardingExperienceProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = useCallback(() => {
    router.push("/onboarding");
  }, [router]);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const dismissModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const contextValue = useMemo(
    () => ({
      isModalOpen,
      openOnboardingModal: openModal,
      closeOnboardingModal: closeModal,
      dismissOnboardingModal: dismissModal,
      isModalVariant: false,
    }),
    [closeModal, dismissModal, isModalOpen, openModal],
  );

  return (
    <OnboardingExperienceContext.Provider value={contextValue}>
      {children}
    </OnboardingExperienceContext.Provider>
  );
}

export const useOnboardingExperience = () => {
  const context = useContext(OnboardingExperienceContext);
  if (!context) {
    throw new Error("useOnboardingExperience deve ser usado dentro de OnboardingExperienceProvider");
  }
  return context;
};
