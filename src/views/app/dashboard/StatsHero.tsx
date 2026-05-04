import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRightLeft, Plus, Wallet } from "lucide-react";

interface StatsHeroProps {
    totalRevenue: number;
    occupancyRate: number;
    variation: number; // Percentage
    onNewBooking: () => void;
    onQuickCheckin: () => void;
    /** When true, hide occupancy rate (for simplified mode) */
    hideOccupancy?: boolean;
}

export function StatsHero({ totalRevenue, occupancyRate, variation, onNewBooking, onQuickCheckin, hideOccupancy = false }: StatsHeroProps) {
    return (
        <div className="col-span-1 lg:col-span-2">
            <Card className="relative h-full overflow-hidden border-none bg-gradient-to-br from-ink-900 to-ink-800 p-6 lg:p-8 text-white shadow-xl dark:from-ink-950 dark:to-black">
                {/* Background blobs for visual flair */}
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-brand-400/10 blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col justify-between gap-8 h-full">
                    <div className="flex items-start justify-between">
                        <div className="space-y-1">
                            <p className="text-sm font-medium text-ink-300">Receita Estimada (Mês)</p>
                            <h2 className="text-4xl font-bold tracking-tight tabular-nums">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRevenue)}
                            </h2>
                            <div className="flex items-center gap-2 mt-2">
                                <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${variation >= 0 ? 'bg-success/10 text-success-300 ring-success/20' : 'bg-warning/10 text-warning-300 ring-warning/20'}`}>
                                    {variation >= 0 ? "+" : ""}{variation}% vs mês passado
                                </span>
                                {!hideOccupancy && (
                                    <span className="text-xs text-ink-400"> • {occupancyRate}% Ocupação</span>
                                )}
                            </div>
                        </div>
                        <div className="rounded-full bg-white/5 p-3 backdrop-blur-sm">
                            <Wallet className="h-6 w-6 text-brand-300" />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Button
                            type="button"
                            aria-label="Nova reserva"
                            onClick={onNewBooking}
                            className="h-12 flex-1 rounded-full bg-brand-400 text-ink-950 hover:bg-brand-300 sm:flex-none sm:px-8 font-semibold"
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            Nova Reserva
                        </Button>
                        <Button
                            type="button"
                            aria-label="Check-in rápido"
                            onClick={onQuickCheckin}
                            variant="outline"
                            className="h-12 flex-1 rounded-full border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white sm:flex-none sm:px-8 border-transparent"
                        >
                            <ArrowRightLeft className="mr-2 h-4 w-4" />
                            Check-in Rápido
                        </Button>
                    </div>
                </div>
            </Card>
        </div>
    );
}
