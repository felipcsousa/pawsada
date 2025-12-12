import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Sparkles, CloudSun } from "lucide-react";

interface DashboardHeaderProps {
    userName: string;
    checkinsToday: number;
}

export function DashboardHeader({ userName, checkinsToday }: DashboardHeaderProps) {
    const now = new Date();

    const getGreeting = () => {
        const hour = now.getHours();
        if (hour < 12) return "Bom dia";
        if (hour < 18) return "Boa tarde";
        return "Boa noite";
    }

    const formattedDate = format(now, "EEEE, d 'de' MMMM", { locale: ptBR });
    const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

    return (
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
                <p className="flex items-center gap-2 text-sm font-medium text-ink-400">
                    <CloudSun className="h-4 w-4" />
                    {capitalizedDate}
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                    {getGreeting()}, {userName}
                </h1>
                <p className="text-sm text-ink-500 sm:text-base">
                    Você tem <strong className="text-ink-900">{checkinsToday} check-ins</strong> previstos para hoje.
                </p>
            </div>

            <div className="hidden sm:block">
                <div className="flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50/50 px-4 py-2 text-sm text-brand-700 shadow-sm">
                    <Sparkles className="h-4 w-4 text-brand-500" />
                    <span>Painel atualizado em tempo real</span>
                </div>
            </div>
        </header>
    );
}

