"use client";

import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import { StepIndicator } from "@/components/onboarding/StepIndicator";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { Step1Identity } from "./steps/Step1Identity";
import { Step2Species } from "./steps/Step2Species";
import { Step3Requirements } from "./steps/Step3Requirements";
import { useOnboardingAutosave } from "@/hooks/useOnboardingAutosave";
import { useAuth } from "@/hooks/useAuth";

export default function Onboarding() {
  const { user } = useAuth();
  const { currentStep, completedSteps, lastSavedAt, lastSaveError, syncOwner } = useOnboardingStore();
  useEffect(() => {
    syncOwner(user?.id ?? null);
  }, [user?.id, syncOwner]);
  useOnboardingAutosave();

  const renderStatus = () => {
    if (lastSaveError) {
      return (
        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-2xl px-4 py-2">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          <span>Erro ao salvar automaticamente: {lastSaveError}</span>
        </div>
      );
    }
    if (lastSavedAt) {
      const formatted = new Intl.DateTimeFormat("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(lastSavedAt));
      return (
        <div className="flex items-center gap-2 text-sm text-success bg-success/10 border border-success/30 rounded-2xl px-4 py-2">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Último salvamento automático às {formatted}</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-sm text-ink-500 bg-surface border border-ink-100 rounded-2xl px-4 py-2">
        <Clock3 className="h-4 w-4 text-ink-300" aria-hidden="true" />
        <span>Preencha os dados obrigatórios para ativar o salvamento automático.</span>
      </div>
    );
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-surface to-brand-50/30 py-8 md:py-12">
      <div className="container max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-display font-bold text-ink-900 mb-2">
            Configure seu hotel pet
          </h1>
          <p className="text-base md:text-lg text-ink-500 font-light">
            Apenas 3 passos para começar a operar
          </p>
        </div>
        
        {/* Step Indicator */}
        <StepIndicator currentStep={currentStep} completedSteps={completedSteps} />
        <div className="mb-6" aria-live="polite">
          {renderStatus()}
        </div>
        
        {/* Content */}
        <div className="bg-white rounded-3xl shadow-e2 p-6 md:p-12">
          {currentStep === 1 && <Step1Identity />}
          {currentStep === 2 && <Step2Species />}
          {currentStep === 3 && <Step3Requirements />}
        </div>
      </div>
    </div>
  );
}
