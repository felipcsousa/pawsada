import type { ReservationStatus, ReservationStayStatus } from "@/lib/supabase/reservations";

export type MessageTemplateId =
  | "request_received"
  | "request_contacted"
  | "request_confirmed"
  | "request_declined"
  | "request_cancelled"
  | "request_date_change"
  | "reminder_check_in"
  | "check_in_confirmed"
  | "check_out_confirmed"
  | "no_show_notice"
  | "thank_you";

type TemplateApplicability = {
  statuses?: ReservationStatus[];
  stayStatuses?: ReservationStayStatus[];
  /** Exclude template if reservation has one of these stay statuses */
  excludeStayStatuses?: ReservationStayStatus[];
};

export type MessageTemplate = {
  id: MessageTemplateId;
  label: string;
  description: string;
  body: string;
  applicability: TemplateApplicability;
  priority: number;
};

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  // ═══════════════════════════════════════════════════════════════
  // FASE 1: PRÉ-CONFIRMAÇÃO
  // ═══════════════════════════════════════════════════════════════
  {
    id: "request_received",
    label: "Pedido recebido",
    description: "Confirma que a solicitação chegou e está em análise.",
    body:
      "Olá {{tutor_name}}! Aqui é do {{hotel_name}}.\n" +
      "Recebemos sua solicitação para {{pet_count}} de {{check_in_date}} a {{check_out_date}}.\n" +
      "A reserva ainda não está confirmada. Em breve confirmaremos os detalhes por aqui.\n" +
      "Pedido #{{reservation_id_short}}.",
    applicability: {
      statuses: ["pending_owner_confirmation"],
    },
    priority: 10,
  },
  {
    id: "request_contacted",
    label: "Contato em andamento",
    description: "Mostra que o hotel já entrou em contato.",
    body:
      "Olá {{tutor_name}}! Estamos em contato para confirmar sua solicitação.\n" +
      "Período: {{check_in_date}} a {{check_out_date}} · {{pet_count}}.\n" +
      "Se quiser ajustar algo, fale com a gente por aqui.\n" +
      "Pedido #{{reservation_id_short}}.",
    applicability: {
      statuses: ["owner_contacted"],
    },
    priority: 20,
  },
  {
    id: "request_date_change",
    label: "Sugerir novas datas",
    description: "Abre espaço para renegociar período.",
    body:
      "Olá {{tutor_name}}! Podemos ajustar as datas da sua solicitação.\n" +
      "Quais datas funcionam melhor para você?",
    applicability: {
      statuses: ["pending_owner_confirmation", "owner_contacted"],
    },
    priority: 60,
  },

  // ═══════════════════════════════════════════════════════════════
  // FASE 2: CONFIRMADO (aguardando check-in)
  // ═══════════════════════════════════════════════════════════════
  {
    id: "request_confirmed",
    label: "Reserva confirmada",
    description: "Confirma a reserva e reforça horários.",
    body:
      "Olá {{tutor_name}}! Sua reserva está confirmada.\n" +
      "Período: {{check_in_date}} a {{check_out_date}} ({{nights}} noites) · {{pet_count}}.\n" +
      "Check-in a partir de {{check_in_time}} e check-out até {{check_out_time}}.\n" +
      "Pedido #{{reservation_id_short}}.",
    applicability: {
      statuses: ["confirmed"],
      excludeStayStatuses: ["checked_in", "checked_out", "no_show"],
    },
    priority: 30,
  },
  {
    id: "reminder_check_in",
    label: "Lembrete de check-in",
    description: "Lembra o tutor sobre o check-in próximo.",
    body:
      "Olá {{tutor_name}}! Lembrando que sua reserva começa em breve.\n" +
      "📅 Check-in: {{check_in_date}} a partir de {{check_in_time}}\n" +
      "🐾 {{pet_count}}\n" +
      "📍 {{hotel_name}}\n" +
      "Estamos esperando vocês!",
    applicability: {
      statuses: ["confirmed"],
      excludeStayStatuses: ["checked_in", "checked_out", "no_show"],
    },
    priority: 35,
  },

  // ═══════════════════════════════════════════════════════════════
  // FASE 3: DURANTE A ESTADIA
  // ═══════════════════════════════════════════════════════════════
  {
    id: "check_in_confirmed",
    label: "Check-in realizado",
    description: "Confirma o check-in no hotel.",
    body:
      "Olá {{tutor_name}}! Check-in realizado para {{pet_count}}.\n" +
      "Qualquer necessidade, fale com a gente por aqui.",
    applicability: {
      stayStatuses: ["checked_in"],
    },
    priority: 25,
  },

  // ═══════════════════════════════════════════════════════════════
  // FASE 4: PÓS-ESTADIA
  // ═══════════════════════════════════════════════════════════════
  {
    id: "check_out_confirmed",
    label: "Check-out concluído",
    description: "Confirma que a hospedagem foi finalizada.",
    body:
      "Olá {{tutor_name}}! Check-out concluído.\n" +
      "Foi um prazer receber {{pets_summary}}. Até a próxima!",
    applicability: {
      stayStatuses: ["checked_out"],
    },
    priority: 26,
  },
  {
    id: "thank_you",
    label: "Agradecimento",
    description: "Agradece a estadia e convida para retornar.",
    body:
      "Olá {{tutor_name}}! 🐾\n" +
      "Obrigado por ter hospedado {{pets_summary}} conosco!\n" +
      "Esperamos que a estadia tenha sido especial.\n" +
      "Ficamos à disposição para a próxima visita. Até breve!",
    applicability: {
      stayStatuses: ["checked_out"],
    },
    priority: 80,
  },

  // ═══════════════════════════════════════════════════════════════
  // CENÁRIOS DE ENCERRAMENTO
  // ═══════════════════════════════════════════════════════════════
  {
    id: "no_show_notice",
    label: "Não compareceu",
    description: "Registra que o tutor não compareceu.",
    body:
      "Olá {{tutor_name}}! Registramos que não houve comparecimento na data combinada ({{check_in_date}}).\n" +
      "Se quiser reagendar, fale com a gente.",
    applicability: {
      stayStatuses: ["no_show"],
    },
    priority: 90,
  },
  {
    id: "request_declined",
    label: "Pedido recusado",
    description: "Informa que não foi possível aceitar.",
    body:
      "Olá {{tutor_name}}! Infelizmente não conseguimos confirmar sua solicitação para {{check_in_date}} a {{check_out_date}}.\n" +
      "Se quiser outras datas, podemos ajudar.\n" +
      "Pedido #{{reservation_id_short}}.",
    applicability: {
      statuses: ["declined"],
    },
    priority: 40,
  },
  {
    id: "request_cancelled",
    label: "Pedido cancelado",
    description: "Confirma o cancelamento solicitado.",
    body:
      "Olá {{tutor_name}}! Confirmamos o cancelamento do pedido #{{reservation_id_short}}.\n" +
      "Se quiser remarcar, é só chamar.",
    applicability: {
      statuses: ["cancelled"],
    },
    priority: 50,
  },
];

export function getTemplateById(id: MessageTemplateId) {
  return MESSAGE_TEMPLATES.find((template) => template.id === id) ?? null;
}

export function getTemplatesForReservation(params: {
  status: ReservationStatus;
  stayStatus?: ReservationStayStatus | null;
}) {
  const { status, stayStatus } = params;

  return MESSAGE_TEMPLATES.filter((template) => {
    const { statuses, stayStatuses, excludeStayStatuses } = template.applicability;

    // Se tiver exclusões e o stayStatus atual estiver na lista de exclusão → não mostra
    if (excludeStayStatuses && stayStatus && excludeStayStatuses.includes(stayStatus)) {
      return false;
    }

    // Template sem restrições é sempre aplicável
    if (!statuses && !stayStatuses) return true;

    // Match por status
    if (statuses?.includes(status)) return true;

    // Match por stayStatus
    if (stayStatus && stayStatuses?.includes(stayStatus)) return true;

    return false;
  }).sort((a, b) => a.priority - b.priority);
}
