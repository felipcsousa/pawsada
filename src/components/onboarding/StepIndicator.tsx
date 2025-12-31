import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
  completedSteps: number[];
}

export function StepIndicator({ currentStep, completedSteps }: StepIndicatorProps) {
  const steps = [
    { number: 1, label: 'Identidade & Contato', shortLabel: 'Identidade' },
    { number: 2, label: 'Espécies & Portes', shortLabel: 'Espécies' },
    { number: 3, label: 'Requisitos & Publicação', shortLabel: 'Publicação' }
  ];

  return (
    <div className="flex items-center justify-between mb-12" role="navigation" aria-label="Progresso do onboarding">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.includes(step.number) && step.number !== currentStep;
        const isCurrent = step.number === currentStep;
        const isPending = !isCurrent && !isCompleted;

        return (
          <div key={step.number} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-2 flex-shrink-0">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300",
                  isCurrent && "bg-brand-400 text-white shadow-e2 ring-4 ring-brand-100 animate-pulse",
                  isCompleted && "bg-success text-white scale-100 animate-in zoom-in-75 duration-300",
                  isPending && "border-2 border-ink-200 text-ink-400 bg-white"
                )}
                aria-current={isCurrent ? "step" : undefined}
              >
                {isCompleted ? (
                  <Check className="w-5 h-5 animate-in zoom-in-50 duration-200" strokeWidth={3} />
                ) : (
                  <span className={cn(
                    "text-sm font-semibold",
                    isCurrent && "animate-in fade-in duration-200"
                  )}>
                    {step.number}
                  </span>
                )}
              </div>

              <span className={cn(
                "text-xs md:text-sm font-medium text-center max-w-[100px] md:max-w-[140px] transition-colors duration-200",
                isCurrent && "text-brand-500 font-semibold",
                isCompleted && "text-success",
                isPending && "text-ink-400"
              )}>
                <span className="hidden md:inline">{step.label}</span>
                <span className="md:hidden">{step.shortLabel}</span>
              </span>
            </div>

            {index < steps.length - 1 && (
              <div className={cn(
                "flex-1 h-0.5 mx-2 md:mx-4 transition-all duration-500 ease-out",
                completedSteps.includes(step.number)
                  ? "bg-gradient-to-r from-success to-success/60"
                  : "bg-ink-200"
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}
