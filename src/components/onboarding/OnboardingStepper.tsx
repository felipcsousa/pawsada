import { User, Dog, ClipboardCheck, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { number: 1, icon: User, hasSubSteps: true },
  { number: 2, icon: Dog, hasSubSteps: false },
  { number: 3, icon: ClipboardCheck, hasSubSteps: true },
] as const;

interface OnboardingStepperProps {
  currentStep: number;
  currentSubStep: number;
  completedSteps: number[];
}

export function OnboardingStepper({
  currentStep,
  currentSubStep,
  completedSteps,
}: OnboardingStepperProps) {
  return (
    <nav aria-label="Progresso do onboarding">
      <ol className="flex items-center gap-2 sm:gap-3">
        {STEPS.map((step, idx) => {
          const isCompleted = completedSteps.includes(step.number);
          const isCurrent = step.number === currentStep;

          return (
            <li key={step.number} className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5">
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all duration-200",
                    isCompleted
                      ? "bg-success border-success text-white"
                      : isCurrent
                        ? "bg-brand-500 border-brand-500 text-white"
                        : "bg-transparent border-ink-200 text-ink-400"
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                  title={`Passo ${step.number}: ${
                    step.number === 1 ? "Identidade" : step.number === 2 ? "Espécies" : "Publicação"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  ) : (
                    <step.icon className="w-4 h-4" />
                  )}
                </div>

                {step.hasSubSteps && (isCurrent || isCompleted) && (
                  <div className="flex gap-1">
                    {[1, 2].map((sub) => (
                      <div
                        key={sub}
                        className={cn(
                          "w-1.5 h-1.5 rounded-full transition-colors",
                          isCompleted
                            ? "bg-success"
                            : isCurrent && sub <= currentSubStep
                              ? "bg-brand-500"
                              : "bg-ink-200"
                        )}
                      />
                    ))}
                  </div>
                )}
              </div>

              {idx < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 w-4 sm:w-6 lg:w-10 rounded-full transition-colors",
                    isCompleted ? "bg-success" : "bg-ink-200"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
