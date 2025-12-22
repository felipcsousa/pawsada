"use client";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

interface ChartData {
    name: string;
    ocupacao: number;
    total: number;
}

interface OccupancyChartProps {
    data: ChartData[];
    loading?: boolean;
    emptyMessage?: string;
}

export function OccupancyChart({ data, loading = false, emptyMessage = "Cadastre alas ativas para acompanhar a ocupação." }: OccupancyChartProps) {
    const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number; payload: { total: number } }[]; label?: string }) => {
        if (active && payload && payload.length) {
            return (
                <div className="rounded-lg border border-ink-100 bg-surface/95 p-3 shadow-lg backdrop-blur-sm">
                    <p className="mb-1 text-sm font-semibold text-ink-900">{label}</p>
                    <div className="flex flex-col gap-1">
                        <p className="text-xs text-brand-600">
                            <span className="font-medium">Ocupados:</span> {payload[0].value}
                        </p>
                        <p className="text-xs text-ink-500">
                            <span className="font-medium">Total:</span> {payload[0].payload.total}
                        </p>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <Card className="flex min-h-[320px] w-full flex-col justify-between rounded-2xl border-ink-100 bg-surface p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h3 className="font-semibold text-ink-900">Ocupação Semanal</h3>
                    <p className="text-sm text-ink-500">Visão geral dos últimos 7 dias</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-brand-500" />
                        Ocupado
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-ink-100" />
                        Livre
                    </span>
                </div>
            </div>

            <div className="h-full w-full min-h-[200px]">
                {loading ? (
                    <div className="flex h-full w-full items-center justify-center">
                        <Skeleton className="h-48 w-full rounded-2xl" />
                    </div>
                ) : data.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis
                                dataKey="name"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 12, fill: '#64748B' }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 12, fill: '#64748B' }}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                            <Bar
                                dataKey="ocupacao"
                                fill="#10B981"
                                radius={[4, 4, 0, 0]}
                                maxBarSize={40}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex h-full items-center justify-center px-6 text-sm text-ink-400">
                        {emptyMessage}
                    </div>
                )}
            </div>
        </Card>
    );
}
