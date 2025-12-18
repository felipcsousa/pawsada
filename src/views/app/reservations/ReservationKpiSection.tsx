import { Clock3, MessageSquare, CheckCircle2 } from "lucide-react";
import { ReservationStats } from "./types";
import { MiniKpiCard } from "./MiniKpiCard";
import { cn } from "@/lib/utils";

interface ReservationKpiSectionProps {
    stats: ReservationStats;
}

export function ReservationKpiSection({ stats }: ReservationKpiSectionProps) {
    return (
        <section className="w-full">
            {/* Mobile: Horizontal Scroll */}
            <div className="flex w-full gap-3 overflow-x-auto pb-2 md:hidden no-scrollbar">
                <MiniKpiCard
                    title="Novos"
                    value={stats.pending}
                    icon={Clock3}
                    color="amber"
                />
                <MiniKpiCard
                    title="Negociação"
                    value={stats.contacted}
                    icon={MessageSquare}
                    color="sky"
                />
                <MiniKpiCard
                    title="Confirmados"
                    value={stats.confirmed}
                    icon={CheckCircle2}
                    color="emerald"
                />
            </div>

            {/* Desktop: Grid */}
            <div className="hidden grid-cols-3 gap-4 md:grid">
                <StatsCard
                    title="Novos pedidos"
                    value={stats.pending}
                    helper="Aguardando resposta"
                    icon={Clock3}
                    color="amber"
                />
                <StatsCard
                    title="Em negociação"
                    value={stats.contacted}
                    helper="Tutor já foi contatado"
                    icon={MessageSquare}
                    color="sky"
                />
                <StatsCard
                    title="Confirmados"
                    value={stats.confirmed}
                    helper={
                        stats.upcomingCheckins
                            ? `${stats.upcomingCheckins} check-in${stats.upcomingCheckins > 1 ? "s" : ""} até 3 dias`
                            : "Sem chegadas próximas"
                    }
                    icon={CheckCircle2}
                    color="emerald"
                />
            </div>
        </section>
    );
}

// Re-implementing a more compact StatsCard for Desktop here or importing if already exists
function StatsCard({
    title,
    value,
    helper,
    icon: Icon,
    color = "brand"
}: {
    title: string;
    value: number;
    helper: string;
    icon: React.ElementType;
    color?: "brand" | "amber" | "sky" | "emerald";
}) {
    const colorStyles = {
        brand: "text-brand-600 bg-brand-50 border-brand-100",
        amber: "text-amber-600 bg-amber-50 border-amber-100",
        sky: "text-sky-600 bg-sky-50 border-sky-100",
        emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
    };

    return (
        <div className={cn("rounded-3xl border p-5 transition shadow-sm bg-white", colorStyles[color])}>
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-semibold opacity-80">{title}</p>
                    <p className="mt-1 text-3xl font-bold tabular-nums text-ink-900">{value}</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                    <Icon className="h-6 w-6" />
                </div>
            </div>
            <p className="mt-4 text-xs font-medium text-ink-500">{helper}</p>
        </div>
    );
}
