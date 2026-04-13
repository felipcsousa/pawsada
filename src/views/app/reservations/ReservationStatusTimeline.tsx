"use client";

import { useMemo } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, Circle, AlertCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReservationRecord, ReservationEventRecord } from "@/lib/supabase/reservations";

type FlowStepState = "completed" | "current" | "upcoming" | "skipped";

interface FlowStep {
    id: string;
    label: string;
    state: FlowStepState;
    timestamp?: string | null;
    description?: string;
}

// Mapeamento de status para steps do fluxo
const STATUS_TO_STEP: Record<string, number> = {
    pending_owner_confirmation: 0,
    owner_contacted: 1,
    confirmed: 2,
};

const STAY_STATUS_TO_STEP: Record<string, number> = {
    checked_in: 3,
    checked_out: 4,
};

const FLOW_LABELS = [
    "Pedido recebido",
    "Contato realizado",
    "Confirmado",
    "Check-in",
    "Check-out",
];

interface ReservationStatusTimelineProps {
    reservation: ReservationRecord;
    events?: ReservationEventRecord[];
}

export function ReservationStatusTimeline({
    reservation,
    events = [],
}: ReservationStatusTimelineProps) {
    const steps = useMemo(() => {
        const { status, stay_status } = reservation;

        // Status de saída (não seguem o fluxo linear)
        if (status === "declined" || status === "cancelled") {
            return buildExitFlowSteps(reservation, events, status);
        }

        // Fluxo normal
        return buildNormalFlowSteps(reservation, events);
    }, [reservation, events]);

    return (
        <div className="rounded-2xl border border-ink-100 bg-white p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-400 mb-4">
                Status da reserva
            </p>
            <ol className="relative space-y-0" role="list" aria-label="Etapas da reserva">
                {steps.map((step, index) => (
                    <TimelineStep
                        key={step.id}
                        step={step}
                        isLast={index === steps.length - 1}
                    />
                ))}
            </ol>
        </div>
    );
}

function TimelineStep({ step, isLast }: { step: FlowStep; isLast: boolean }) {
    const Icon = getStepIcon(step.state);
    const iconColorClass = getIconColorClass(step.state);
    const labelColorClass = getLabelColorClass(step.state);
    const lineColorClass = step.state === "completed" ? "bg-emerald-300" : "bg-ink-100";

    return (
        <li className="relative flex gap-3 pb-4 last:pb-0" role="listitem">
            {/* Vertical line */}
            {!isLast && (
                <div
                    className={cn(
                        "absolute left-[11px] top-6 w-0.5 h-[calc(100%-12px)]",
                        lineColorClass
                    )}
                    aria-hidden="true"
                />
            )}

            {/* Icon */}
            <div
                className={cn(
                    "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 bg-white",
                    step.state === "completed" && "border-emerald-500",
                    step.state === "current" && "border-brand-500 ring-4 ring-brand-100",
                    step.state === "upcoming" && "border-ink-200",
                    step.state === "skipped" && "border-rose-300"
                )}
            >
                <Icon className={cn("h-3.5 w-3.5", iconColorClass)} aria-hidden="true" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                    <p className={cn("text-sm font-semibold", labelColorClass)}>
                        {step.label}
                    </p>
                    {step.timestamp && (
                        <span className="text-[10px] text-ink-400 tabular-nums shrink-0">
                            {formatEventTime(step.timestamp)}
                        </span>
                    )}
                </div>
                {step.description && (
                    <p className="text-xs text-ink-500 mt-0.5">{step.description}</p>
                )}
            </div>
        </li>
    );
}

function buildNormalFlowSteps(
    reservation: ReservationRecord,
    events: ReservationEventRecord[]
): FlowStep[] {
    const { status, stay_status } = reservation;

    // Determina o step atual
    let currentStepIndex = STATUS_TO_STEP[status] ?? 0;
    if (status === "confirmed" && stay_status) {
        const stayStep = STAY_STATUS_TO_STEP[stay_status];
        if (stayStep !== undefined) {
            currentStepIndex = stayStep;
        }
    }

    // Mapa de eventos por status para obter timestamps
    const eventTimestamps = getEventTimestamps(events);

    return FLOW_LABELS.map((label, index) => {
        let state: FlowStepState;
        if (stay_status === "checked_out") {
            // Se o checkout já foi realizado, tudo está completo
            state = "completed";
        } else if (index < currentStepIndex) {
            state = "completed";
        } else if (index === currentStepIndex) {
            state = "current";
        } else {
            state = "upcoming";
        }

        // Obter timestamp do evento correspondente
        const timestamp = getTimestampForStep(index, eventTimestamps, reservation);

        return {
            id: `step-${index}`,
            label,
            state,
            timestamp,
        };
    });
}

function buildExitFlowSteps(
    reservation: ReservationRecord,
    events: ReservationEventRecord[],
    exitStatus: "declined" | "cancelled"
): FlowStep[] {
    const eventTimestamps = getEventTimestamps(events);

    // Mostrar os steps até onde chegou, depois o status de saída
    const stepsBeforeExit: FlowStep[] = [];

    // Pedido recebido sempre aconteceu
    stepsBeforeExit.push({
        id: "step-0",
        label: FLOW_LABELS[0],
        state: "completed",
        timestamp: reservation.created_at,
    });

    // Verifica se teve contato antes de sair
    const hadContact = events.some((e) => e.status === "owner_contacted");
    if (hadContact) {
        stepsBeforeExit.push({
            id: "step-1",
            label: FLOW_LABELS[1],
            state: "completed",
            timestamp: eventTimestamps.owner_contacted,
        });
    }

    // Adiciona o status de saída
    stepsBeforeExit.push({
        id: `step-${exitStatus}`,
        label: exitStatus === "declined" ? "Pedido recusado" : "Cancelado",
        state: "skipped",
        timestamp: eventTimestamps[exitStatus],
        description:
            exitStatus === "declined"
                ? "Não foi possível confirmar"
                : "Reserva encerrada pelo hotel ou tutor",
    });

    return stepsBeforeExit;
}

function getEventTimestamps(events: ReservationEventRecord[]): Record<string, string | null> {
    const timestamps: Record<string, string | null> = {};

    for (const event of events) {
        if (!timestamps[event.status]) {
            timestamps[event.status] = event.created_at;
        }
    }

    return timestamps;
}

function getTimestampForStep(
    stepIndex: number,
    eventTimestamps: Record<string, string | null>,
    reservation: ReservationRecord
): string | null {
    switch (stepIndex) {
        case 0:
            return reservation.created_at;
        case 1:
            return eventTimestamps.owner_contacted ?? null;
        case 2:
            return eventTimestamps.confirmed ?? null;
        case 3:
            return reservation.actual_check_in_at ?? null;
        case 4:
            return reservation.actual_check_out_at ?? null;
        default:
            return null;
    }
}

function getStepIcon(state: FlowStepState) {
    switch (state) {
        case "completed":
            return Check;
        case "current":
            return Circle;
        case "skipped":
            return XCircle;
        default:
            return Circle;
    }
}

function getIconColorClass(state: FlowStepState): string {
    switch (state) {
        case "completed":
            return "text-emerald-500";
        case "current":
            return "text-brand-500 fill-brand-500";
        case "skipped":
            return "text-rose-400";
        default:
            return "text-ink-300";
    }
}

function getLabelColorClass(state: FlowStepState): string {
    switch (state) {
        case "completed":
            return "text-ink-700";
        case "current":
            return "text-ink-900";
        case "skipped":
            return "text-rose-600";
        default:
            return "text-ink-400";
    }
}

function formatEventTime(isoDate: string): string {
    try {
        return format(parseISO(isoDate), "dd/MM · HH:mm", { locale: ptBR });
    } catch {
        return "";
    }
}
