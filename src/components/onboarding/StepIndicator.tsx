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
      {steps.map((step, index) => (
        <div key={step.number} className="flex items-center flex-1">
          <div className="flex flex-col items-center gap-2 flex-shrink-0">
            <div 
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200",
                step.number === currentStep && "bg-brand-400 text-white shadow-e2 ring-4 ring-brand-100",
                completedSteps.includes(step.number) && step.number !== currentStep && "bg-success text-white",
                step.number !== currentStep && !completedSteps.includes(step.number) && "border-2 border-ink-200 text-ink-400 bg-white"
              )}
              aria-current={step.number === currentStep ? "step" : undefined}
            >
              {completedSteps.includes(step.number) && step.number !== currentStep ? (
                <Check className="w-5 h-5" />
              ) : (
                <span className="text-sm font-semibold">{step.number}</span>
              )}
            </div>
            
            <span className={cn(
              "text-xs md:text-sm font-medium text-center max-w-[100px] md:max-w-[140px]",
              step.number === currentStep ? "text-brand-400" : "text-ink-400"
            )}>
              <span className="hidden md:inline">{step.label}</span>
              <span className="md:hidden">{step.shortLabel}</span>
            </span>
          </div>
          
          {index < steps.length - 1 && (
            <div className={cn(
              "flex-1 h-0.5 mx-2 md:mx-4 transition-colors duration-200",
              completedSteps.includes(step.number) ? "bg-success" : "bg-ink-200"
            )} />
          )}
        </div>
      ))}
    </div>
  );
}
