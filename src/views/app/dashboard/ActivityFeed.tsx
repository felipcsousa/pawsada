import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ChevronRight, MessageSquare, AlertCircle } from "lucide-react";

export interface ActivityItem {
    id: string;
    type: "success" | "warning" | "info" | "message";
    title: string;
    time: string;
    description?: string;
}

interface ActivityFeedProps {
    activities: ActivityItem[];
    emptyMessage?: string;
}

export function ActivityFeed({ activities, emptyMessage = "Sem atividades registradas." }: ActivityFeedProps) {
    return (
        <div className="flex h-full flex-col rounded-2xl border border-ink-100 bg-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
                <h3 className="font-semibold text-ink-900">Atividades Recentes</h3>
                <Button variant="ghost" size="sm" className="md:h-8 text-xs text-ink-500 hover:text-ink-900">
                    Ver tudo
                </Button>
            </div>
            {activities.length ? (
                <div className="divide-y divide-ink-50">
                    {activities.map((item) => (
                        <div key={item.id} className="group flex items-start gap-4 p-4 transition-colors hover:bg-ink-50/50">
                            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${item.type === 'success' ? 'bg-success/10 border-success/20 text-success' :
                                item.type === 'warning' ? 'bg-warning/10 border-warning/20 text-warning' :
                                    item.type === 'message' ? 'bg-brand-50 border-brand-100 text-brand-600' :
                                        'bg-ink-100 border-ink-200 text-ink-500'
                                }`}>
                                {item.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
                                {item.type === 'warning' && <AlertCircle className="h-4 w-4" />}
                                {item.type === 'message' && <MessageSquare className="h-4 w-4" />}
                                {item.type === 'info' && <Avatar className="h-full w-full"><AvatarFallback className="text-[10px] bg-transparent">SYS</AvatarFallback></Avatar>}
                            </div>
                            <div className="flex-1 space-y-0.5">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-ink-900">{item.title}</p>
                                    <span className="text-xs text-ink-400">{item.time}</span>
                                </div>
                                {item.description && <p className="text-sm text-ink-500 line-clamp-1">{item.description}</p>}
                            </div>
                            <ChevronRight className="mt-1 h-4 w-4 text-ink-300 opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-1 items-center justify-center px-6 py-10 text-sm text-ink-400">
                    {emptyMessage}
                </div>
            )}
        </div>
    );
}
