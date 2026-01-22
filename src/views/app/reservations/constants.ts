import { MessageSquare, CheckCircle2, XCircle, RotateCcw, AlertTriangle, Clock3 } from "lucide-react";
import { ReservationStatus, ReservationStayStatus } from "@/lib/supabase/reservations";
import { ReservationFilter, ReservationAction } from "./types";

export const RESERVATION_FILTERS: ReservationFilter[] = [
    {
        key: "pending",
        label: "Novos pedidos",
        helper: "Aguardam resposta do hotel",
        statuses: ["pending_owner_confirmation"],
    },
    {
        key: "contacted",
        label: "Contato realizado",
        helper: "Tutor já foi contatado",
        statuses: ["owner_contacted"],
    },
    {
        key: "confirmed",
        label: "Confirmados",
        helper: "Check-in programado",
        statuses: ["confirmed"],
    },
    {
        key: "closed",
        label: "Encerrados",
        helper: "Recusados ou cancelados",
        statuses: ["declined", "cancelled"],
    },
    {
        key: "all",
        label: "Todos",
        helper: "Visão completa",
        statuses: [],
    },
];

export const STATUS_META: Record<
    ReservationStatus,
    {
        label: string;
        badgeClass: string;
        description: string;
    }
> = {
    pending_owner_confirmation: {
        label: "Novo pedido",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        description: "Aguardando resposta do hotel",
    },
    owner_contacted: {
        label: "Contato realizado",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        description: "Tutor em conversa",
    },
    confirmed: {
        label: "Confirmado",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        description: "Check-in programado",
    },
    declined: {
        label: "Recusado",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        description: "Sem vaga ou fora de perfil",
    },
    cancelled: {
        label: "Cancelado",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
        description: "Reserva encerrada",
    },
};

export const STAY_STATUS_META: Record<
    ReservationStayStatus,
    {
        label: string;
        badgeClass: string;
        description: string;
    }
> = {
    not_arrived: {
        label: "Aguardando check-in",
        badgeClass: "bg-ink-50 text-ink-600 border-ink-200",
        description: "Estadia ainda não iniciada",
    },
    checked_in: {
        label: "Hospedado",
        badgeClass: "bg-brand-50 text-brand-700 border-brand-200",
        description: "Pets já estão no hotel",
    },
    checked_out: {
        label: "Check-out concluído",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        description: "Estadia finalizada",
    },
    no_show: {
        label: "Não compareceu",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
        description: "Tutor não compareceu",
    },
};

export const SOURCE_LABEL: Record<string, string> = {
    public_form: "Site / Formulário",
    internal: "Criado no painel",
    imported: "Importado",
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
    wing_changed: "Ala alterada",
    dates_changed: "Datas alteradas",
    pets_updated: "Pets atualizados",
    whatsapp_message_sent: "Mensagem WhatsApp enviada",
};

export const STATUS_ACTIONS: Partial<Record<ReservationStatus, ReservationAction[]>> = {
    pending_owner_confirmation: [
        { target: "owner_contacted", label: "Marcar contato", variant: "secondary", icon: MessageSquare },
        { target: "confirmed", label: "Confirmar reserva", variant: "default", icon: CheckCircle2 },
        {
            target: "declined",
            label: "Recusar pedido",
            variant: "destructive",
            icon: XCircle,
            warning: "O tutor será marcado como recusado e o pedido sairá da pipeline. Você poderá reabrir depois, mas sem avisos automáticos.",
        },
    ],
    owner_contacted: [
        { target: "confirmed", label: "Confirmar reserva", variant: "default", icon: CheckCircle2 },
        {
            target: "declined",
            label: "Recusar pedido",
            variant: "destructive",
            icon: XCircle,
            warning: "Este pedido será encerrado e você precisará reabrir manualmente se mudar de ideia.",
        },
        {
            target: "pending_owner_confirmation",
            label: "Voltar para novos pedidos",
            variant: "outline",
            icon: RotateCcw,
            requiresNote: true,
            noteLabel: "Explique o motivo do retorno",
        },
    ],
    confirmed: [
        {
            target: "cancelled",
            label: "Cancelar",
            variant: "outline",
            icon: AlertTriangle,
            warning: "Cancelar remove o pedido da fila de check-in. O tutor precisará ser avisado manualmente.",
        },
        {
            target: "owner_contacted",
            label: "Voltar para negociação",
            variant: "secondary",
            icon: RotateCcw,
            requiresNote: true,
            noteLabel: "O que motivou o retorno?",
        },
    ],
    declined: [
        {
            target: "owner_contacted",
            label: "Reabrir negociação",
            variant: "secondary",
            icon: RotateCcw,
            requiresNote: true,
            noteLabel: "Compartilhe o contexto do retorno",
        },
    ],
    cancelled: [
        {
            target: "owner_contacted",
            label: "Reabrir negociação",
            variant: "secondary",
            icon: RotateCcw,
            requiresNote: true,
            noteLabel: "Compartilhe o contexto do retorno",
        },
    ],
};
