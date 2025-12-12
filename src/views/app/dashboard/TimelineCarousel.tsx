import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Clock, Dog, LogIn, LogOut } from "lucide-react";

interface TimelineItem {
    id: string;
    time: string;
    type: "checkin" | "checkout";
    petName: string;
    tutorName: string;
    petSize?: string;
}

interface TimelineCarouselProps {
    items: TimelineItem[];
}

export function TimelineCarousel({ items }: TimelineCarouselProps) {
    if (items.length === 0) {
        return (
            <div className="flex h-32 w-full items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-ink-50/50 text-ink-400">
                <p className="text-sm">Nenhum evento próximo</p>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="mb-4 flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-ink-900">Linha do Tempo</h3>
                <span className="text-xs text-ink-400">Próximas 12h</span>
            </div>
            <ScrollArea className="w-full whitespace-nowrap pb-4">
                <div className="flex w-max space-x-3 px-1">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className={cn(
                                "group relative flex w-64 flex-col gap-3 rounded-2xl border p-4 transition-all hover:shadow-md",
                                item.type === "checkin"
                                    ? "border-brand-200 bg-brand-50/30 hover:border-brand-300 hover:bg-brand-50/80"
                                    : "border-ink-200 bg-surface hover:border-ink-300"
                            )}
                        >
                            <div className="flex items-center justify-between">
                                <div className={cn(
                                    "flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold uppercase tracking-wide",
                                    item.type === "checkin" ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-600"
                                )}>
                                    {item.type === "checkin" ? <LogIn className="h-3 w-3" /> : <LogOut className="h-3 w-3" />}
                                    {item.time}
                                </div>
                                <Badge variant="outline" className="border-ink-200 bg-white/50">{item.petSize}</Badge>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                                    item.type === "checkin" ? "bg-brand-100 text-brand-600" : "bg-ink-100 text-ink-500"
                                )}>
                                    <Dog className="h-5 w-5" />
                                </div>
                                <div className="flex flex-col overflow-hidden">
                                    <span className="truncate font-semibold text-ink-900">{item.petName}</span>
                                    <span className="truncate text-xs text-ink-500">{item.tutorName}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <ScrollBar orientation="horizontal" className="hidden" />
            </ScrollArea>
        </div>
    );
}
