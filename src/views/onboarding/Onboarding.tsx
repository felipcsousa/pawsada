"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { OnboardingHeader } from "@/components/onboarding/OnboardingHeader";
import { useOnboardingStore } from "@/domains/onboarding";
import { Step1aContact } from "./steps/Step1aContact";
import { Step1bAddress } from "./steps/Step1bAddress";
import { Step2Species } from "./steps/Step2Species";
import { Step3aConfig } from "./steps/Step3aConfig";
import { Step3bReview } from "./steps/Step3bReview";
import { useOnboardingAutosave } from "@/domains/onboarding";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner } from "@/domains/hotels";

export default function Onboarding() {
  const router = useRouter();

  const { user, loading } = useAuth();
  const {
    currentStep,
    currentSubStep,
    completedSteps,
    syncOwner,
    hydrateFromServer,
    step1Data,
  } = useOnboardingStore();
  const { flushPending } = useOnboardingAutosave();
  const [isHydrating, setIsHydrating] = useState(false);
  const [wasHydrated, setWasHydrated] = useState(false);

  useEffect(() => {
    if (loading) return;
    syncOwner(user?.id ?? null);
  }, [loading, user?.id, syncOwner]);

  useEffect(() => {
    async function loadDraft() {
      if (loading || !user?.id || step1Data) return;
      setIsHydrating(true);
      try {
        const hotel = await fetchHotelByOwner(user.id);
        if (hotel) {
          hydrateFromServer(hotel);
          setWasHydrated(true);
          setTimeout(() => setWasHydrated(false), 5000);
        }
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to hydrate onboarding data:", error);
        }
      } finally {
        setIsHydrating(false);
      }
    }
    loadDraft();
  }, [loading, user?.id, step1Data, hydrateFromServer]);

  const handleExit = () => {
    router.push("/today");
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return currentSubStep === 1 ? (
          <Step1aContact onFlushDraft={flushPending} onExit={handleExit} />
        ) : (
          <Step1bAddress onFlushDraft={flushPending} onExit={handleExit} />
        );
      case 2:
        return <Step2Species onFlushDraft={flushPending} onExit={handleExit} />;
      case 3:
        return currentSubStep === 1 ? (
          <Step3aConfig onFlushDraft={flushPending} onExit={handleExit} />
        ) : (
          <Step3bReview onFlushDraft={flushPending} onExit={handleExit} />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-dvh bg-surface flex flex-col">
      <OnboardingHeader
        currentStep={currentStep}
        currentSubStep={currentSubStep}
        completedSteps={completedSteps}
      />

      <main className="flex-1 flex items-start justify-center px-4 md:px-8 py-6 md:py-8">
        <div className="w-full max-w-2xl">
          {wasHydrated && (
            <div className="mb-4 p-3 bg-brand-50 text-brand-700 rounded-xl text-sm flex items-center justify-center animate-in fade-in slide-in-from-top-2">
              Rascunho restaurado! Continue de onde parou.
            </div>
          )}

          {(loading || isHydrating) ? (
            <div className="flex flex-col items-center justify-center h-[50vh]">
              <Loader2 className="h-8 w-8 animate-spin text-brand-400 mb-4" />
              <p className="text-ink-500">Carregando seus dados...</p>
            </div>
          ) : (
            <div className="animate-in fade-in duration-300 slide-in-from-right-4">
              {renderStep()}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
