"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { OnboardingSidebar } from "@/components/onboarding/OnboardingSidebar";
import { useOnboardingStore } from "@/domains/onboarding";
import { Step1Identity } from "./steps/Step1Identity";
import { Step2Species } from "./steps/Step2Species";
import { Step3Requirements } from "./steps/Step3Requirements";
import { useOnboardingAutosave } from "@/domains/onboarding";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner } from "@/domains/hotels";
import { cn } from "@/lib/utils";

import { useOnboardingExperience } from "@/contexts/OnboardingExperienceContext";

type OnboardingProps = {
  variant?: "page" | "modal";
};

export default function Onboarding({ variant = "page" }: OnboardingProps) {
  const router = useRouter();
  const isModalVariant = variant === "modal";

  // In modal variant, use the experience context to close the modal.
  // In page variant, navigate away (e.g., to /today) on exit.
  let closeOnboardingModal: () => void;
  try {
    const experience = useOnboardingExperience();
    closeOnboardingModal = isModalVariant
      ? experience.closeOnboardingModal
      : () => router.push("/today");
  } catch {
    // Context not available (e.g., onboarding route page outside protected layout)
    closeOnboardingModal = () => router.push("/today");
  }

  const { user, loading } = useAuth();
  const {
    currentStep,
    completedSteps,
    syncOwner,
    hydrateFromServer,
    step1Data,
  } = useOnboardingStore();
  const { flushPending } = useOnboardingAutosave();
  const [isHydrating, setIsHydrating] = useState(false);
  const [wasHydrated, setWasHydrated] = useState(false);

  // Sync owner ID with user
  useEffect(() => {
    if (loading) return;
    syncOwner(user?.id ?? null);
  }, [loading, user?.id, syncOwner]);

  // Hydrate from server if localStorage is empty
  useEffect(() => {
    async function loadDraft() {
      if (loading || !user?.id || step1Data) return; // Skip if auth pending, no user, or already have data

      setIsHydrating(true);
      try {
        const hotel = await fetchHotelByOwner(user.id);
        if (hotel) {
          hydrateFromServer(hotel);
          setWasHydrated(true); // Show "draft restored" banner
          // Auto-hide banner after 5 seconds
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

  // For the page variant, we want a centered container.
  // For the modal variant, we might already be inside a dialog, so we just fill it.
  // But generally, we want this "card" look for both.

  const outerWrapperClasses = isModalVariant
    ? "contents"
    : "min-h-screen bg-neutral-100 flex items-center justify-center p-4 md:p-8";

  const cardClasses = cn(
    "bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row w-full transition-all",
    isModalVariant 
      ? "w-full md:w-[90vw] max-w-5xl h-full md:h-[650px] max-h-[90dvh] md:max-h-[calc(100dvh-4rem)]" 
      : "max-w-5xl md:min-h-[600px]"
  );

  // Sidebar width - hidden on mobile for modal to save space
  const sidebarClasses = cn(
    "flex-shrink-0",
    isModalVariant 
      ? "hidden md:block md:w-[320px] lg:w-[360px]" 
      : "w-full md:w-[320px] lg:w-[360px]"
  );

  // Content area - ensure scrollable on mobile with keyboard
  const contentClasses = "flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 lg:p-10 relative min-h-0";

  return (
    <div className={outerWrapperClasses}>
      <div className={cardClasses}>
        {/* Sidebar */}
        <aside className={sidebarClasses}>
          <OnboardingSidebar currentStep={currentStep} completedSteps={completedSteps} />
        </aside>

        {/* Main Content */}
        <main className={contentClasses}>
          {/* Mobile Progress Bar for modal variant */}
          {isModalVariant && (
            <div className="md:hidden mb-4">
              <MobileProgressBar currentStep={currentStep} completedSteps={completedSteps} />
            </div>
          )}

          <div className="max-w-2xl mx-auto">
            {/* Draft Restored Banner (Optional placement here or strictly transient toast) */}
            {wasHydrated && (
              <div className="mb-6 p-3 bg-brand-50 text-brand-700 rounded-xl text-sm flex items-center justify-center animate-in fade-in slide-in-from-top-2">
                Rascunho restaurado! Continue de onde parou.
              </div>
            )}

            {(loading || isHydrating) ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-brand-400 mb-4" />
                <p className="text-ink-500">Carregando seus dados...</p>
              </div>
            ) : (
              <div className="animate-in fade-in duration-300 slide-in-from-right-4">
                {currentStep === 1 && <Step1Identity onFlushDraft={flushPending} onExit={closeOnboardingModal} />}
                {currentStep === 2 && <Step2Species onFlushDraft={flushPending} onExit={closeOnboardingModal} />}
                {currentStep === 3 && <Step3Requirements onFlushDraft={flushPending} onExit={closeOnboardingModal} />}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

const STEP_LABELS = ["", "Identidade", "Espécies", "Publicação"];

function MobileProgressBar({ currentStep, completedSteps }: { currentStep: number; completedSteps: number[] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-ink-900">
          Passo {currentStep} de 3
        </span>
        <span className="text-xs text-ink-500">
          {completedSteps.length}/3 concluídos
        </span>
      </div>
      <div className="flex gap-2">
        {[1, 2, 3].map((step) => {
          const isCompleted = completedSteps.includes(step);
          const isCurrent = step === currentStep;
          return (
            <div key={step} className="flex-1">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  isCompleted
                    ? "bg-success"
                    : isCurrent
                      ? "bg-brand-500"
                      : "bg-ink-100"
                }`}
              />
              <p className={`mt-1 text-[10px] font-medium truncate ${
                isCurrent ? "text-ink-900" : "text-ink-400"
              }`}>
                {STEP_LABELS[step]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
