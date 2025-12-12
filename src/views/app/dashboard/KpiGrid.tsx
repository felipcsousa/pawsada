import { Card } from "@/components/ui/card";
import { ArrowDownRight, ArrowUpRight, BedDouble, CalendarCheck, Clock, DoorOpen } from "lucide-react";

interface KpiGridProps {
    checkins: number;
    checkouts: number;
    pending: number;
    inHouse: number;
}

export function KpiGrid({ checkins, checkouts, pending, inHouse }: KpiGridProps) {
    return (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 h-full">
            {/* Check-ins - Green Highlight */}
            <Card className="flex flex-col justify-between border-brand-200 bg-brand-50/50 p-5 shadow-sm transition-all hover:bg-brand-50 hover:shadow-md dark:border-brand-800 dark:bg-brand-900/20">
                <div className="flex items-start justify-between">
                    <div className="rounded-lg bg-brand-100 p-2 text-brand-600 dark:bg-brand-900 dark:text-brand-400">
                        <DoorOpen className="h-5 w-5" />
                    </div>
                    {checkins > 0 && (
                        <span className="flex items-center text-xs font-medium text-brand-600">
                            <ArrowUpRight className="mr-0.5 h-3 w-3" />
                            Entrando
                        </span>
                    )}
                </div>
                <div className="mt-4">
                    <div className="text-2xl font-bold bg-gradient-to-br from-brand-900 to-brand-600 bg-clip-text text-transparent dark:from-brand-100 dark:to-brand-400 tabular-nums">
                        {checkins}
                    </div>
                    <p className="text-xs font-medium text-brand-600/80 dark:text-brand-400/80">Check-ins Hoje</p>
                </div>
            </Card>

            {/* Pendentes - Warning if > 0 */}
            <Card className="flex flex-col justify-between border-ink-100 bg-surface p-5 shadow-sm transition-all hover:border-warning-300 hover:shadow-md">
                <div className="flex items-start justify-between">
                    <div className={`rounded-lg p-2 ${pending > 0 ? 'bg-warning/10 text-warning' : 'bg-ink-100 text-ink-500'}`}>
                        <Clock className="h-5 w-5" />
                    </div>
                    {pending > 0 && (
                        <span className="flex h-2 w-2 rounded-full bg-warning" />
                    )}
                </div>
                <div className="mt-4">
                    <div className="text-2xl font-bold text-ink-900 tabular-nums">{pending}</div>
                    <p className="text-xs font-medium text-ink-500">Pendentes</p>
                </div>
            </Card>

            {/* In House */}
            <Card className="flex flex-col justify-between border-ink-100 bg-surface p-5 shadow-sm transition-all hover:border-ink-200 hover:shadow-md">
                <div className="flex items-start justify-between">
                    <div className="rounded-lg bg-ink-100 p-2 text-ink-500">
                        <BedDouble className="h-5 w-5" />
                    </div>
                </div>
                <div className="mt-4">
                    <div className="text-2xl font-bold text-ink-900 tabular-nums">{inHouse}</div>
                    <p className="text-xs font-medium text-ink-500">Hospedados</p>
                </div>
            </Card>

            {/* Checkouts */}
            <Card className="flex flex-col justify-between border-ink-100 bg-surface p-5 shadow-sm transition-all hover:border-ink-200 hover:shadow-md">
                <div className="flex items-start justify-between">
                    <div className="rounded-lg bg-ink-100 p-2 text-ink-500">
                        <CalendarCheck className="h-5 w-5" />
                    </div>
                    {checkouts > 0 && (
                        <span className="flex items-center text-xs font-medium text-ink-400">
                            <ArrowDownRight className="mr-0.5 h-3 w-3" />
                            Saindo
                        </span>
                    )}
                </div>
                <div className="mt-4">
                    <div className="text-2xl font-bold text-ink-900 tabular-nums">{checkouts}</div>
                    <p className="text-xs font-medium text-ink-500">Check-outs</p>
                </div>
            </Card>
        </div>
    );
}
