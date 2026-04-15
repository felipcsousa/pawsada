"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import Onboarding from "@/views/onboarding/Onboarding";
import { useOnboardingStatus } from "@/domains/onboarding";
import { useAuth } from "@/hooks/useAuth";

type OnboardingExperienceContextValue = {
  isModalOpen: boolean;
  openOnboardingModal: () => void;
  closeOnboardingModal: () => void;
  dismissOnboardingModal: () => void;
  isModalVariant: boolean;
};

const OnboardingExperienceContext = createContext<OnboardingExperienceContextValue | undefined>(undefined);

export function OnboardingExperienceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { loading, requiresOnboarding } = useOnboardingStatus();
  const isMobile = useIsMobile();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasLoadedPreference, setHasLoadedPreference] = useState(false);
  const [wasDismissed, setWasDismissed] = useState(false);

  const storageKey = user ? `onboarding-modal-dismissed:${user.id}` : null;

  useEffect(() => {
    if (!storageKey || typeof window === "undefined") {
      setWasDismissed(false);
      setHasLoadedPreference(true);
      return;
    }

    const stored = window.localStorage.getItem(storageKey);
    setWasDismissed(stored === "dismissed");
    setHasLoadedPreference(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loading && hasLoadedPreference) {
      if (!requiresOnboarding) {
        setIsModalOpen(false);
        return;
      }

      if (!wasDismissed) {
        setIsModalOpen(true);
      }
    }
  }, [loading, hasLoadedPreference, wasDismissed, requiresOnboarding]);

  useEffect(() => {
    if (!user) {
      setIsModalOpen(false);
      setWasDismissed(false);
      setHasLoadedPreference(false);
    }
  }, [user]);

  const handleModalClose = useCallback(() => {
    setIsModalOpen(false);
    if (storageKey && typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, "dismissed");
    }
    setWasDismissed(true);
  }, [storageKey]);

  const handleSaveAndExit = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const openModal = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const contextValue = useMemo(
    () => ({
      isModalOpen,
      openOnboardingModal: openModal,
      closeOnboardingModal: handleSaveAndExit,
      dismissOnboardingModal: handleModalClose,
      isModalVariant: isMobile ? true : isModalOpen,
    }),
    [handleModalClose, handleSaveAndExit, isModalOpen, isMobile, openModal],
  );

  return (
    <OnboardingExperienceContext.Provider value={contextValue}>
      {children}
      {isMobile ? (
        <Drawer open={isModalOpen} onOpenChange={(open) => (open ? setIsModalOpen(true) : handleModalClose())}>
          <DrawerContent className="max-h-[95vh]">
            <DrawerHeader className="sr-only">
              <DrawerTitle>Configuração Inicial</DrawerTitle>
              <DrawerDescription>
                Complete as informações do seu hotel para começar a usar o Pawsada.
              </DrawerDescription>
            </DrawerHeader>
            <div className="overflow-y-auto">
              <Onboarding variant="modal" />
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={isModalOpen} onOpenChange={(open) => (open ? setIsModalOpen(true) : handleModalClose())}>
          <DialogContent
            className="max-w-full w-full h-full md:max-w-fit md:w-auto md:h-auto border-none bg-transparent p-0 shadow-none overflow-hidden"
            aria-describedby="onboarding-description"
          >
            <DialogHeader className="sr-only">
              <DialogTitle>Configuração Inicial</DialogTitle>
              <DialogDescription id="onboarding-description">
                Complete as informações do seu hotel para começar a usar o Pawsada.
              </DialogDescription>
            </DialogHeader>
            <Onboarding variant="modal" />
          </DialogContent>
        </Dialog>
      )}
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
