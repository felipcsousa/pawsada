import { useMemo } from "react";
import { Check, User, Dog, ClipboardCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * @deprecated Use OnboardingStepper + OnboardingHeader instead.
 * The onboarding page is now full-bleed with a horizontal stepper.
 */
interface OnboardingSidebarProps {
    currentStep: number;
    completedSteps: number[];
}

export function OnboardingSidebar({ currentStep, completedSteps }: OnboardingSidebarProps) {
    const steps = [
        {
            number: 1,
            label: 'Identidade & Contato',
            description: 'Adicione os dados do seu hotel',
            icon: User
        },
        {
            number: 2,
            label: 'Espécies & Portes',
            description: 'Defina quem você atende',
            icon: Dog
        },
        {
            number: 3,
            label: 'Requisitos & Publicação',
            description: 'Configurações finais',
            icon: ClipboardCheck
        }
    ];

    const progressPercentage = useMemo(() => {
        const completedCount = completedSteps.length;
        return Math.round((completedCount / steps.length) * 100);
    }, [completedSteps, steps.length]);

    return (
        <div className="bg-zinc-900 text-white p-6 md:p-8 flex flex-col h-full min-h-[400px]">
            <div className="mb-8">
                <h2 className="text-2xl font-bold mb-1 font-display">Começar</h2>
                <p className="text-zinc-400 text-sm mb-4">
                    Complete os passos {completedSteps.length}/{steps.length}
                </p>
                {/* Custom Progress Bar Style */}
                <div
                    className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={progressPercentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progresso do onboarding"
                >
                    <div
                        className="h-full bg-success transition-all duration-500 ease-out"
                        style={{ width: `${progressPercentage}%` }}
                    />
                </div>
            </div>

            <div className="space-y-3 flex-1" role="list">
                {steps.map((step) => {
                    const isCompleted = completedSteps.includes(step.number);
                    const isCurrent = step.number === currentStep;

                    return (
                        <div
                            key={step.number}
                            role="listitem"
                            aria-current={isCurrent ? "step" : undefined}
                            className={cn(
                                "group flex items-center gap-4 p-3 rounded-xl transition-all duration-200 border border-transparent",
                                isCurrent ? "bg-zinc-800 border-zinc-700 shadow-sm" : "hover:bg-zinc-800/50",
                                isCompleted && !isCurrent && "opacity-80"
                            )}
                        >
                            <div
                                className={cn(
                                    "w-10 h-10 rounded-lg flex items-center justify-center border transition-colors",
                                    isCompleted ? "bg-success border-success text-white" :
                                        isCurrent ? "bg-white text-zinc-900 border-white" : "bg-transparent border-zinc-700 text-zinc-400"
                                )}
                                aria-hidden="true"
                            >
                                {isCompleted ? (
                                    <Check className="w-5 h-5" />
                                ) : (
                                    <step.icon className="w-5 h-5" />
                                )}
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className={cn(
                                    "font-medium text-sm transition-colors",
                                    isCurrent || isCompleted ? "text-white" : "text-zinc-400"
                                )}>
                                    {step.label}
                                </h3>
                                <p className="text-xs text-zinc-500 truncate">
                                    {step.description}
                                </p>
                            </div>

                            {isCompleted && (
                                <div className="flex-shrink-0 text-success">
                                    <Check className="w-4 h-4 ml-2" aria-hidden="true" />
                                    <span className="sr-only">Concluído</span>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-800">
                <div className="flex items-center gap-3 text-zinc-500 text-xs">
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-zinc-400" />
                    </div>
                    <span>Configuração do Hotel</span>
                </div>
            </div>
        </div>
    );
}
