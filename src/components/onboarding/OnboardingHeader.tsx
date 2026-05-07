"use client";

import Link from "next/link";
import { OnboardingStepper } from "./OnboardingStepper";

interface OnboardingHeaderProps {
  currentStep: number;
  currentSubStep: number;
  completedSteps: number[];
}

export function OnboardingHeader({
  currentStep,
  currentSubStep,
  completedSteps,
}: OnboardingHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-ink-200">
      <div className="flex items-center justify-between h-14 px-4 md:px-8 max-w-4xl mx-auto">
        <Link
          href="/today"
          className="text-lg font-display font-bold text-ink-900 hover:text-brand-600 transition-colors"
        >
          Pawsada
        </Link>

        <OnboardingStepper
          currentStep={currentStep}
          currentSubStep={currentSubStep}
          completedSteps={completedSteps}
        />

        <div className="w-20 hidden sm:block" />
      </div>
    </header>
  );
}
