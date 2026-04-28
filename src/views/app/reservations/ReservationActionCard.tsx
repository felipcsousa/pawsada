"use client";

import { useMemo } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LogIn, LogOut, UserX, RotateCcw, MessageSquare, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReservationRecord, ReservationStatus, ReservationStayStatus } from "@/lib/supabase/reservations";
import type { ReservationAction, ReservationStayAction } from "./types";

interface UnifiedAction {
    type: "status" | "stay";
    id: string;
    label: string;
    description?: string;
    icon: React.ElementType;
    variant: "default" | "secondary" | "destructive" | "outline";
    isPrimary: boolean;
    // For status actions
    statusTarget?: ReservationStatus;
    statusAction?: ReservationAction;
    // For stay actions
    stayAction?: ReservationStayAction;
}

interface ReservationActionCardProps {
    reservation: ReservationRecord;
    onStatusAction: (reservation: ReservationRecord, action: ReservationAction) => void;
    onStayAction: (reservation: ReservationRecord, action: ReservationStayAction) => void;
    isUpdating: boolean;
    isStayUpdating: boolean;
}

export function ReservationActionCard({
    reservation,
    onStatusAction,
    onStayAction,
    isUpdating,
    isStayUpdating,
}: ReservationActionCardProps) {
    const actions = useMemo(
        () => buildActionsForReservation(reservation),
        [reservation]
    );

    const primaryAction = actions.find((a) => a.isPrimary);
    const secondaryActions = actions.filter((a) => !a.isPrimary);

    if (actions.length === 0) {
        return (
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/50 to-white p-5">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-emerald-800">Reserva concluída</p>
                        <p className="text-xs text-emerald-600">Este pedido foi finalizado com sucesso.</p>
                    </div>
                </div>
            </div>
        );
    }

    const contextMessage = getContextMessage(reservation);
    const isLoading = isUpdating || isStayUpdating;

    return (
        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/50 to-white p-5 space-y-4">
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand-600">
                    Próximo passo
                </span>
            </div>

            {primaryAction && (
                <div className="space-y-2">
                    <Button
                        type="button"
                        size="lg"
                        className="w-full rounded-xl h-12 text-sm font-bold gap-2 shadow-sm"
                        onClick={() => handleActionClick(primaryAction, reservation, onStatusAction, onStayAction)}
                        disabled={isLoading}
                    >
                        <primaryAction.icon className="h-5 w-5" aria-hidden="true" />
                        {primaryAction.label}
                    </Button>
                    {primaryAction.description && (
                        <p className="text-xs text-ink-500 text-center">{primaryAction.description}</p>
                    )}
                </div>
            )}

            {contextMessage && (
                <p className="text-xs text-ink-500 text-center italic">{contextMessage}</p>
            )}

            {secondaryActions.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-ink-100">
                    <span className="text-[10px] text-ink-400 font-medium">Outras ações:</span>
                    {secondaryActions.map((action) => (
                        <Button
                            key={action.id}
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={cn(
                                "rounded-full text-xs font-medium h-7 px-3",
                                action.variant === "destructive" && "text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                            )}
                            onClick={() => handleActionClick(action, reservation, onStatusAction, onStayAction)}
                            disabled={isLoading}
                        >
                            {action.label}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    );
}

function handleActionClick(
    action: UnifiedAction,
    reservation: ReservationRecord,
    onStatusAction: (reservation: ReservationRecord, action: ReservationAction) => void,
    onStayAction: (reservation: ReservationRecord, action: ReservationStayAction) => void
) {
    if (action.type === "status" && action.statusAction) {
        onStatusAction(reservation, action.statusAction);
    } else if (action.type === "stay" && action.stayAction) {
        onStayAction(reservation, action.stayAction);
    }
}

function buildActionsForReservation(reservation: ReservationRecord): UnifiedAction[] {
    const { status, stay_status } = reservation;
    const effectiveStayStatus = stay_status ?? "not_arrived";
    const todayIso = format(new Date(), "yyyy-MM-dd");
    const actions: UnifiedAction[] = [];

    // Status: pending_owner_confirmation
    if (status === "pending_owner_confirmation") {
        actions.push({
            type: "status",
            id: "contact",
            label: "Marcar contato",
            description: "Indica que você entrou em contato com o tutor",
            icon: MessageSquare,
            variant: "default",
            isPrimary: true,
            statusTarget: "owner_contacted",
            statusAction: {
                target: "owner_contacted",
                label: "Marcar contato",
                variant: "secondary",
                icon: MessageSquare,
            },
        });
        actions.push({
            type: "status",
            id: "confirm-direct",
            label: "Confirmar direto",
            icon: CheckCircle2,
            variant: "secondary",
            isPrimary: false,
            statusTarget: "confirmed",
            statusAction: {
                target: "confirmed",
                label: "Confirmar reserva",
                variant: "default",
                icon: CheckCircle2,
            },
        });
        actions.push({
            type: "status",
            id: "decline",
            label: "Recusar",
            icon: XCircle,
            variant: "destructive",
            isPrimary: false,
            statusTarget: "declined",
            statusAction: {
                target: "declined",
                label: "Recusar pedido",
                variant: "destructive",
                icon: XCircle,
                warning: "O tutor será marcado como recusado e o pedido sairá da pipeline.",
            },
        });
    }

    // Status: owner_contacted
    if (status === "owner_contacted") {
        actions.push({
            type: "status",
            id: "confirm",
            label: "Confirmar reserva",
            description: "Tutor concordou, confirme a reserva",
            icon: CheckCircle2,
            variant: "default",
            isPrimary: true,
            statusTarget: "confirmed",
            statusAction: {
                target: "confirmed",
                label: "Confirmar reserva",
                variant: "default",
                icon: CheckCircle2,
            },
        });
        actions.push({
            type: "status",
            id: "decline",
            label: "Recusar",
            icon: XCircle,
            variant: "destructive",
            isPrimary: false,
            statusTarget: "declined",
            statusAction: {
                target: "declined",
                label: "Recusar pedido",
                variant: "destructive",
                icon: XCircle,
                warning: "Este pedido será encerrado.",
            },
        });
        actions.push({
            type: "status",
            id: "back",
            label: "Voltar para novos",
            icon: RotateCcw,
            variant: "outline",
            isPrimary: false,
            statusTarget: "pending_owner_confirmation",
            statusAction: {
                target: "pending_owner_confirmation",
                label: "Voltar para novos pedidos",
                variant: "outline",
                icon: RotateCcw,
                requiresNote: true,
                noteLabel: "Explique o motivo do retorno",
            },
        });
    }

    // Status: confirmed + not_arrived
    if (status === "confirmed" && effectiveStayStatus === "not_arrived") {
        actions.push({
            type: "stay",
            id: "check-in",
            label: "Fazer check-in",
            description: "Registrar entrada do pet no hotel",
            icon: LogIn,
            variant: "default",
            isPrimary: true,
            stayAction: "check_in",
        });

        // No-show só se a data de check-in já passou ou é hoje
        if (reservation.check_in_date <= todayIso) {
            actions.push({
                type: "stay",
                id: "no-show",
                label: "Não compareceu",
                icon: UserX,
                variant: "destructive",
                isPrimary: false,
                stayAction: "no_show",
            });
        }

        actions.push({
            type: "status",
            id: "cancel",
            label: "Cancelar",
            icon: AlertTriangle,
            variant: "outline",
            isPrimary: false,
            statusTarget: "cancelled",
            statusAction: {
                target: "cancelled",
                label: "Cancelar",
                variant: "outline",
                icon: AlertTriangle,
                warning: "Cancelar remove o pedido da fila de check-in.",
            },
        });
    }

    // Status: confirmed + checked_in
    if (status === "confirmed" && effectiveStayStatus === "checked_in") {
        actions.push({
            type: "stay",
            id: "check-out",
            label: "Fazer check-out",
            description: "Registrar saída do pet",
            icon: LogOut,
            variant: "default",
            isPrimary: true,
            stayAction: "check_out",
        });
    }

    // Status: confirmed + no_show
    if (status === "confirmed" && effectiveStayStatus === "no_show") {
        actions.push({
            type: "stay",
            id: "revert-no-show",
            label: "Reabrir check-in",
            description: "Desfazer marcação de não comparecimento",
            icon: RotateCcw,
            variant: "default",
            isPrimary: true,
            stayAction: "revert_no_show",
        });
    }

    // Status: declined ou cancelled
    if (status === "declined" || status === "cancelled") {
        actions.push({
            type: "status",
            id: "reopen",
            label: "Reabrir negociação",
            description: "Voltar a conversar com o tutor",
            icon: RotateCcw,
            variant: "default",
            isPrimary: true,
            statusTarget: "owner_contacted",
            statusAction: {
                target: "owner_contacted",
                label: "Reabrir negociação",
                variant: "secondary",
                icon: RotateCcw,
                requiresNote: true,
                noteLabel: "Compartilhe o contexto do retorno",
            },
        });
    }

    return actions;
}

function getContextMessage(reservation: ReservationRecord): string | null {
    const { status, stay_status, check_in_date, check_out_date, check_in_window_start, check_out_window_start } = reservation;
    const effectiveStayStatus = stay_status ?? "not_arrived";

    /** Normalize "HH:mm:ss" or "HH:mm" to "HH:mm" */
    const toHHMM = (v: string | null): string | null => {
        if (!v) return null;
        const m = v.match(/^(\d{2}:\d{2})/);
        return m ? m[1] : null;
    };

    if (status === "confirmed" && effectiveStayStatus === "not_arrived") {
        const formattedDate = format(parseISO(check_in_date), "dd 'de' MMMM", { locale: ptBR });
        const time = toHHMM(check_in_window_start);
        return time ? `Chegada prevista: ${formattedDate} às ${time}` : `Chegada prevista: ${formattedDate}`;
    }

    if (status === "confirmed" && effectiveStayStatus === "checked_in") {
        const formattedDate = format(parseISO(check_out_date), "dd 'de' MMMM", { locale: ptBR });
        const time = toHHMM(check_out_window_start);
        return time ? `Saída prevista: ${formattedDate} às ${time}` : `Saída prevista: ${formattedDate}`;
    }

    return null;
}
