import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface MiniKpiCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    color?: "brand" | "amber" | "sky" | "emerald";
    className?: string;
}

const colorStyles = {
    brand: "text-brand-600 bg-brand-50 border-brand-100",
    amber: "text-amber-600 bg-amber-50 border-amber-100",
    sky: "text-sky-600 bg-sky-50 border-sky-100",
    emerald: "text-emerald-600 bg-emerald-50 border-emerald-100",
};

export function MiniKpiCard({ title, value, icon: Icon, color = "brand", className }: MiniKpiCardProps) {
    return (
        <div className={cn(
            "flex min-w-[140px] items-center gap-3 rounded-2xl border p-3 shadow-sm",
            colorStyles[color],
            className
        )}>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 shadow-sm">
                <Icon className="h-4 w-4" />
            </div>
            <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{title}</p>
                <p className="text-lg font-bold tabular-nums leading-none">{value}</p>
            </div>
        </div>
    );
}
