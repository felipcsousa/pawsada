import AppShell from "@/components/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  AlertCircle,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Dog,
  FileText,
  MessageCircle,
  Pencil,
  PhoneCall,
  Plus,
  Sparkles
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType, ReactNode } from "react";

type KpiId = "newToday" | "pendingUnder24h" | "checkinsToday" | "checkoutsToday";

type VaccineStatus = "ok" | "missing" | "unknown";
type BookingStatus = "pending" | "approved" | "inHouse" | "checkout";

type DashboardCardMeta = {
  type: "checkin" | "checkout" | "stay" | "pending" | "manual";
  hoursAgo?: number;
  isNewToday?: boolean;
};

type SheetAction =
  | "approve"
  | "reject"
  | "confirm-checkin"
  | "confirm-checkout"
  | "message"
  | "edit"
  | "request-info"
  | "schedule-call"
  | "add-note"
  | "prepare-exit";

type TimelineItem = {
  status: string;
  at: string;
  actor: string;
};

type OrderDetail = {
  id: string;
  status: BookingStatus;
  tutor: {
    name: string;
    phone: string;
    whatsapp: string;
    email?: string;
  };
  pets: Array<{
    name: string;
    breed: string;
    age: string;
    size: "P" | "M" | "G";
    notes?: string;
    needsMedication?: boolean;
    vaccinesUpToDate: boolean;
  }>;
  stay: {
    checkIn: string;
    checkOut: string;
    nights: number;
    room?: string;
  };
  internalNotes: string[];
  timeline: TimelineItem[];
  nextAction?: string;
};

type DashboardCardBase = {
  id: string;
  tutorName: string;
  tutorInitials: string;
  petName?: string;
  petSize?: "P" | "M" | "G";
  searchTokens: string[];
  meta: DashboardCardMeta;
  detail?: OrderDetail;
};

type CheckinCard = DashboardCardBase & {
  time: string;
  status: BookingStatus;
  vaccines: VaccineStatus;
  observations?: string;
};

type CheckoutCard = DashboardCardBase & {
  time: string;
  status: BookingStatus;
};

type StayCard = DashboardCardBase & {
  daysHosted: number;
  medications?: string;
};

type PendingCard = DashboardCardBase & {
  submittedHoursAgo: number;
  status: BookingStatus;
  requestedService: string;
};

type AlertCard = {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  relatedFilter?: KpiId;
};

const ORDER_DETAILS: Record<string, OrderDetail> = {
  "order-101": {
    id: "order-101",
    status: "pending",
    tutor: {
      name: "Bruna Lins",
      phone: "+55 11 98888-1122",
      whatsapp: "https://wa.me/5511988881122",
      email: "bruna.lins@email.com",
    },
    pets: [
      {
        name: "Milo",
        breed: "Golden Retriever",
        age: "2 anos",
        size: "G",
        notes: "Prefere quarto com ar-condicionado",
        vaccinesUpToDate: true,
      },
    ],
    stay: {
      checkIn: "Hoje às 08:30",
      checkOut: "18 de nov às 17:00",
      nights: 4,
      room: "Quarto Energia",
    },
    internalNotes: [
      "Tutora pediu banho relaxante no segundo dia",
      "Separar brinquedo favorito (bolinha azul)",
    ],
    timeline: [
      { status: "Pedido criado", at: "Ontem • 19:20", actor: "Tutor (app)" },
      { status: "Documentos enviados", at: "Hoje • 07:55", actor: "Tutor" },
    ],
    nextAction: "Confirmar check-in com 1 toque",
  },
  "order-102": {
    id: "order-102",
    status: "approved",
    tutor: {
      name: "Rafael Moura",
      phone: "+55 11 97777-3355",
      whatsapp: "https://wa.me/5511977773355",
      email: "rafael.moura@email.com",
    },
    pets: [
      {
        name: "Luna",
        breed: "Shih-tzu",
        age: "4 anos",
        size: "P",
        notes: "Medicação Dermacare às 20h",
        needsMedication: true,
        vaccinesUpToDate: false,
      },
    ],
    stay: {
      checkIn: "Hoje às 10:00",
      checkOut: "17 de nov às 12:00",
      nights: 3,
      room: "Suíte Aromaterapia",
    },
    internalNotes: ["Enviar mensagem padrão de boas-vindas após check-in"],
    timeline: [
      { status: "Pedido aprovado", at: "Ontem • 14:05", actor: "Você" },
      { status: "Vacinas pendentes", at: "Hoje • 07:10", actor: "Sistema" },
    ],
    nextAction: "Solicitar carteirinha de vacinação",
  },
  "order-201": {
    id: "order-201",
    status: "checkout",
    tutor: {
      name: "Lia Fernandes",
      phone: "+55 11 96666-2233",
      whatsapp: "https://wa.me/5511966662233",
      email: "lia.fernandes@email.com",
    },
    pets: [
      {
        name: "Thor",
        breed: "Bulldog Francês",
        age: "5 anos",
        size: "M",
        notes: "Tutora pediu fotos diárias",
        vaccinesUpToDate: true,
      },
    ],
    stay: {
      checkIn: "11 de nov às 09:00",
      checkOut: "Hoje às 15:30",
      nights: 5,
      room: "Quarto Zen",
    },
    internalNotes: ["Oferecer pacote fidelidade na saída"],
    timeline: [
      { status: "Check-in confirmado", at: "11 nov • 09:05", actor: "Você" },
      { status: "Banho realizado", at: "13 nov • 18:40", actor: "Equipe grooming" },
    ],
    nextAction: "Preparar saída e enviar diário do pet",
  },
  "order-301": {
    id: "order-301",
    status: "inHouse",
    tutor: {
      name: "Renata Alves",
      phone: "+55 11 95555-8899",
      whatsapp: "https://wa.me/5511955558899",
      email: "renata.alves@email.com",
    },
    pets: [
      {
        name: "Bidu",
        breed: "Beagle",
        age: "3 anos",
        size: "M",
        notes: "Passeios curtos após refeições",
        vaccinesUpToDate: true,
      },
    ],
    stay: {
      checkIn: "12 de nov às 11:30",
      checkOut: "19 de nov às 17:00",
      nights: 7,
      room: "Suíte Jardim",
    },
    internalNotes: ["Registrar medicação Alervet às 09h"],
    timeline: [
      { status: "Check-in realizado", at: "12 nov • 11:45", actor: "Bruno (Equipe)" },
      { status: "Nota interna adicionada", at: "Ontem • 18:10", actor: "Você" },
    ],
    nextAction: "Adicionar nota após passeio da tarde",
  },
  "order-302": {
    id: "order-302",
    status: "pending",
    tutor: {
      name: "Diego Castro",
      phone: "+55 11 94444-7788",
      whatsapp: "https://wa.me/5511944447788",
      email: "diego.castro@email.com",
    },
    pets: [
      {
        name: "Mel",
        breed: "SRD",
        age: "1 ano",
        size: "P",
        notes: "Primeira hospedagem, tutor ansioso",
        vaccinesUpToDate: true,
      },
    ],
    stay: {
      checkIn: "15 de nov às 08:00",
      checkOut: "18 de nov às 10:00",
      nights: 3,
    },
    internalNotes: ["Agendar ligação às 11h para tirar dúvidas"],
    timeline: [
      { status: "Pedido recebido", at: "Há 14 horas", actor: "Tutor (landing page)" },
    ],
    nextAction: "Aprovar ou solicitar info adicional",
  },
};

const CHECKINS_TODAY: CheckinCard[] = [
  {
    id: "order-101",
    tutorName: "Bruna Lins",
    tutorInitials: "BL",
    petName: "Milo",
    petSize: "G",
    time: "08:30",
    status: "pending",
    vaccines: "ok",
    observations: "Prefere quarto com ar-condicionado",
    searchTokens: ["bruna", "lins", "milo", "golden", "check-in"],
    meta: { type: "checkin", hoursAgo: 12, isNewToday: true },
    detail: ORDER_DETAILS["order-101"],
  },
  {
    id: "order-102",
    tutorName: "Rafael Moura",
    tutorInitials: "RM",
    petName: "Luna",
    petSize: "P",
    time: "10:00",
    status: "approved",
    vaccines: "missing",
    observations: "Solicitar carteirinha",
    searchTokens: ["rafael", "moura", "luna", "shih-tzu", "check-in"],
    meta: { type: "checkin", hoursAgo: 10, isNewToday: true },
    detail: ORDER_DETAILS["order-102"],
  },
];

const CHECKOUTS_TODAY: CheckoutCard[] = [
  {
    id: "order-201",
    tutorName: "Lia Fernandes",
    tutorInitials: "LF",
    petName: "Thor",
    petSize: "M",
    time: "15:30",
    status: "checkout",
    searchTokens: ["lia", "fernandes", "thor", "checkout"],
    meta: { type: "checkout", hoursAgo: 3 },
    detail: ORDER_DETAILS["order-201"],
  },
];

const STAYS_NOW: StayCard[] = [
  {
    id: "order-301",
    tutorName: "Renata Alves",
    tutorInitials: "RA",
    petName: "Bidu",
    petSize: "M",
    daysHosted: 3,
    medications: "Alervet 09h",
    searchTokens: ["renata", "alves", "bidu", "hospedado"],
    meta: { type: "stay" },
    detail: ORDER_DETAILS["order-301"],
  },
];

const PENDING_REQUESTS: PendingCard[] = [
  {
    id: "order-302",
    tutorName: "Diego Castro",
    tutorInitials: "DC",
    requestedService: "Hospedagem + banho",
    submittedHoursAgo: 14,
    status: "pending",
    searchTokens: ["diego", "castro", "mel", "pendente"],
    meta: { type: "pending", hoursAgo: 14, isNewToday: true },
    detail: ORDER_DETAILS["order-302"],
  },
];

const ALERTS: AlertCard[] = [
  {
    id: "alert-1",
    title: "Check-in amanhã sem aprovação",
    description: "Mel (Diego Castro) chega às 08h. Revise vacinas e aprove o pedido",
    icon: CalendarClock,
    relatedFilter: "pendingUnder24h",
  },
  {
    id: "alert-2",
    title: "Tutor sinalizou vacinas atrasadas",
    description: "Luna precisa enviar comprovante antes do check-in",
    icon: AlertCircle,
    relatedFilter: "newToday",
  },
];

const KPI_LABELS: Record<KpiId, string> = {
  newToday: "Novos hoje",
  pendingUnder24h: "Pendentes <24h",
  checkinsToday: "Check-ins hoje",
  checkoutsToday: "Check-outs hoje",
};

const KPI_BADGE_HINT: Record<KpiId, string> = {
  newToday: "Novos pedidos",
  pendingUnder24h: "Esperando ação",
  checkinsToday: "Entradas previstas",
  checkoutsToday: "Saídas previstas",
};

const SECTION_FILTER_MAP: Record<string, KpiId[]> = {
  checkins: ["newToday", "pendingUnder24h", "checkinsToday"],
  checkouts: ["checkoutsToday"],
  stays: ["newToday", "pendingUnder24h", "checkinsToday", "checkoutsToday"],
  pending: ["newToday", "pendingUnder24h"],
  manual: ["newToday", "pendingUnder24h", "checkinsToday", "checkoutsToday"],
};

const statusBadgeClass: Record<BookingStatus, string> = {
  pending: "bg-warning/15 text-warning border-warning/20",
  approved: "bg-success/15 text-success border-success/20",
  inHouse: "bg-info/10 text-info border-info/20",
  checkout: "bg-brand-100 text-brand-600 border-brand-100",
};

const statusLabel: Record<BookingStatus, string> = {
  pending: "Pendente",
  approved: "Aprovado",
  inHouse: "Hospedado",
  checkout: "Pré check-out",
};

const vaccineBadge: Record<VaccineStatus, { label: string; className: string }> = {
  ok: { label: "Vacinas em dia", className: "bg-success/10 text-success border-success/20" },
  missing: { label: "Vacinas pendentes", className: "bg-warning/15 text-warning border-warning/20" },
  unknown: { label: "Sem informação", className: "bg-ink-200/50 text-ink-600 border-ink-200" },
};

const ACTION_FEEDBACK: Record<SheetAction, { title: string; description: string }> = {
  approve: {
    title: "Pedido aprovado",
    description: "O tutor foi avisado e verá o status atualizado no app.",
  },
  reject: {
    title: "Pedido recusado",
    description: "Enviamos uma mensagem informando os próximos passos ao tutor.",
  },
  "confirm-checkin": {
    title: "Check-in confirmado",
    description: "Tudo certo! A hospedagem começou oficialmente.",
  },
  "confirm-checkout": {
    title: "Check-out confirmado",
    description: "Atualizamos a estadia e geramos o resumo para o tutor.",
  },
  message: {
    title: "Mensagem enviada",
    description: "Template aplicado com os dados do pedido.",
  },
  edit: {
    title: "Pedido atualizado",
    description: "Os dados do pedido foram ajustados com sucesso.",
  },
  "request-info": {
    title: "Solicitação enviada",
    description: "O tutor recebeu um pedido de informações adicionais.",
  },
  "schedule-call": {
    title: "Ligação agendada",
    description: "A tarefa ficou registrada na timeline deste pedido.",
  },
  "add-note": {
    title: "Nota adicionada",
    description: "A equipe verá a nova nota imediatamente.",
  },
  "prepare-exit": {
    title: "Saída preparada",
    description: "Checklist de saída liberado para a equipe.",
  },
};

function capitalizeFirst(text: string) {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getGreeting(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function matchesActiveFilter(item: { meta: DashboardCardMeta }, filter: KpiId | null) {
  if (!filter) return true;
  if (filter === "newToday") return Boolean(item.meta.isNewToday);
  if (filter === "pendingUnder24h") return typeof item.meta.hoursAgo === "number" && item.meta.hoursAgo < 24;
  if (filter === "checkinsToday") return item.meta.type === "checkin";
  if (filter === "checkoutsToday") return item.meta.type === "checkout";
  return true;
}

function matchesSearch(item: { searchTokens: string[] }, term: string) {
  if (!term) return true;
  const normalized = term.toLowerCase();
  return item.searchTokens.some((token) => token.toLowerCase().includes(normalized));
}

const TodayDashboard = () => {
  const now = new Date();
  const [activeFilter, setActiveFilter] = useState<KpiId | null>(null);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [focusedAction, setFocusedAction] = useState<SheetAction | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState(Date.now());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedSearch = window.sessionStorage.getItem("today-dashboard:search");
    const storedFilter = window.sessionStorage.getItem("today-dashboard:filter") as KpiId | null;

    if (storedSearch) {
      setSearch(storedSearch);
    }
    if (storedFilter && (Object.keys(KPI_LABELS) as KpiId[]).includes(storedFilter)) {
      setActiveFilter(storedFilter);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem("today-dashboard:search", search);
  }, [search]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (activeFilter) {
      window.sessionStorage.setItem("today-dashboard:filter", activeFilter);
    } else {
      window.sessionStorage.removeItem("today-dashboard:filter");
    }
  }, [activeFilter]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setLastSyncAt(Date.now());
    }, 60000);

    return () => window.clearInterval(interval);
  }, []);

  const greeting = getGreeting(now);
  const formattedDate = capitalizeFirst(
    format(now, "EEEE, d 'de' MMMM", {
      locale: ptBR,
    }),
  );

  const kpis = useMemo(() => {
    const newTodayCount = CHECKINS_TODAY.filter((item) => item.meta.isNewToday).length +
      PENDING_REQUESTS.filter((item) => item.meta.isNewToday).length;

    const pendingUnder24hCount = CHECKINS_TODAY.filter((item) =>
      typeof item.meta.hoursAgo === "number" && item.meta.hoursAgo < 24,
    ).length +
      PENDING_REQUESTS.filter((item) => item.submittedHoursAgo < 24).length;

    return [
      { id: "newToday" as const, count: newTodayCount },
      { id: "pendingUnder24h" as const, count: pendingUnder24hCount },
      { id: "checkinsToday" as const, count: CHECKINS_TODAY.length },
      { id: "checkoutsToday" as const, count: CHECKOUTS_TODAY.length },
    ];
  }, []);

  const filteredCheckins = CHECKINS_TODAY.filter(
    (item) => matchesActiveFilter(item, activeFilter) && matchesSearch(item, search),
  );
  const filteredCheckouts = CHECKOUTS_TODAY.filter(
    (item) => matchesActiveFilter(item, activeFilter) && matchesSearch(item, search),
  );
  const filteredStays = STAYS_NOW.filter(
    (item) => matchesActiveFilter(item, activeFilter) && matchesSearch(item, search),
  );
  const filteredPending = PENDING_REQUESTS.filter(
    (item) => matchesActiveFilter(item, activeFilter) && matchesSearch(item, search),
  ).sort((a, b) => b.submittedHoursAgo - a.submittedHoursAgo);

  const relevantAlerts = ALERTS.filter((alert) => !activeFilter || alert.relatedFilter === activeFilter);

  const shouldRenderSection = (sectionKey: keyof typeof SECTION_FILTER_MAP) => {
    if (!activeFilter) return true;
    return SECTION_FILTER_MAP[sectionKey].includes(activeFilter);
  };

  const openOrderDetails = (detail: OrderDetail | null | undefined, action?: SheetAction) => {
    if (!detail) return;
    setSelectedOrder(detail);
    setFocusedAction(action ?? null);
    setIsSheetOpen(true);
  };

  const closeOrderDetails = () => {
    setIsSheetOpen(false);
    setFocusedAction(null);
    setSelectedOrder(null);
  };

  const handleSheetAction = (action: SheetAction) => {
    if (!selectedOrder) return;

    const feedback = ACTION_FEEDBACK[action];
    toast({
      title: feedback?.title ?? "Ação concluída",
      description: feedback?.description ?? `${selectedOrder.tutor.name} foi atualizado(a).`,
    });

    closeOrderDetails();
  };

  return (
    <AppShell>
      <main
        className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 pb-10 pt-6 lg:py-8"
        style={{ gap: "var(--spacing-8)" }}
      >
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm text-ink-400">{formattedDate}</p>
            <h1 className="text-2xl font-semibold text-ink-900">
              {greeting}, Ana!
            </h1>
            <div className="flex items-center gap-2 text-xs text-ink-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success/40" aria-hidden="true" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" aria-hidden="true" />
              </span>
              <span>Atualizado {formatDistanceToNow(lastSyncAt, { addSuffix: true, locale: ptBR })}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-brand-50/60 px-4 py-3 text-sm text-brand-600 shadow-[var(--shadow-soft-sm)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Prepare-se: 3 check-ins amanhã</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 lg:grid lg:grid-cols-4 lg:flex-nowrap">
            {kpis.map(({ id, count }) => {
              const isActive = activeFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveFilter(isActive ? null : id)}
                  className={cn(
                    "flex items-center gap-3 rounded-full border px-4 py-2 shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
                    isActive
                      ? "border-brand-400 bg-brand-50 text-brand-600"
                      : "border-ink-200/60 bg-surface-alt text-ink-600 hover:border-brand-200 hover:text-brand-600",
                  )}
                >
                  <span className="text-lg font-semibold tabular-nums">{count}</span>
                  <div className="flex flex-col items-start leading-tight">
                    <span className="text-[11px] uppercase tracking-wide text-ink-400">
                      {KPI_BADGE_HINT[id]}
                    </span>
                    <span className="text-sm font-medium">{KPI_LABELS[id]}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por tutor, pet ou status"
              className="h-11 rounded-full border-ink-200 bg-surface-alt pl-5 pr-12 text-sm"
            />
            {search && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute inset-y-1 right-1 h-9 rounded-full px-3 text-xs"
                onClick={() => setSearch("")}
              >
                Limpar
              </Button>
            )}
          </div>
        </section>

        {relevantAlerts.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between text-sm font-medium text-ink-500">
              <span>Alertas inteligentes</span>
              {activeFilter && (
                <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setActiveFilter(null)}>
                  Limpar filtros
                </Button>
              )}
            </div>
            <div className="space-y-3">
              {relevantAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => alert.relatedFilter && setActiveFilter(alert.relatedFilter)}
                  className="flex w-full items-start gap-3 rounded-[var(--radius-md)] border border-brand-100 bg-brand-50/60 px-4 py-3 text-left shadow-[var(--shadow-soft-sm)] transition hover:border-brand-400 hover:bg-brand-50"
                >
                  <alert.icon className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden="true" />
                  <div className="flex flex-1 flex-col">
                    <strong className="text-sm text-ink-900">{alert.title}</strong>
                    <span className="text-sm text-ink-600">{alert.description}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-ink-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        )}

        {shouldRenderSection("checkins") && (
          <Section title="Check-ins de hoje" count={filteredCheckins.length}>
            {filteredCheckins.length === 0 ? (
              <EmptyState icon={CalendarCheck2} title="Sem check-ins por enquanto" description="Quando um tutor confirmar, ele aparece aqui." />
            ) : (
              <div className="space-y-3">
                {filteredCheckins.map((item) => {
                  const statusStyles = statusBadgeClass[item.status];
                  const vaccineInfo = vaccineBadge[item.vaccines];
                  const isSelected = selectedOrder?.id === item.id;

                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "flex flex-col gap-3 rounded-[var(--radius-md)] border border-ink-200/80 bg-surface px-4 py-4 shadow-[var(--shadow-soft-sm)]",
                        isSelected && "border-brand-400 shadow-e2",
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-ink-900">
                            {item.petName} <span className="text-ink-400">• {item.petSize}</span>
                          </p>
                          <p className="text-sm text-ink-500">Tutor: {item.tutorName}</p>
                        </div>
                        <Badge className={cn("border", statusStyles)}>{statusLabel[item.status]}</Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
                        <Badge className={cn("border", vaccineInfo.className)}>{vaccineInfo.label}</Badge>
                        {item.observations && <Badge variant="outline">Obs: {item.observations}</Badge>}
                        <Badge variant="outline" className="border-ink-200 text-ink-500">
                          <Clock3 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                          {item.time}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          icon={ClipboardCheck}
                          label="Confirmar check-in"
                          onClick={() => openOrderDetails(item.detail, "confirm-checkin")}
                        />
                        <ActionButton
                          icon={MessageCircle}
                          label="WhatsApp"
                          onClick={() => openOrderDetails(item.detail, "message")}
                          variant="secondary"
                        />
                        <ActionButton
                          icon={CalendarClock}
                          label="Reagendar"
                          onClick={() => openOrderDetails(item.detail, "edit")}
                          variant="secondary"
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        {shouldRenderSection("checkouts") && (
          <Section title="Check-outs de hoje" count={filteredCheckouts.length}>
            {filteredCheckouts.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Sem check-outs" description="Nada para liberar agora." />
            ) : (
              <div className="space-y-3">
                {filteredCheckouts.map((item) => {
                  const isSelected = selectedOrder?.id === item.id;
                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "flex flex-col gap-3 rounded-[var(--radius-md)] border border-ink-200/70 bg-surface px-4 py-4 shadow-[var(--shadow-soft-sm)]",
                        isSelected && "border-brand-400 shadow-e2",
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{item.petName}</p>
                          <p className="text-sm text-ink-500">Tutor: {item.tutorName}</p>
                        </div>
                        <Badge className={cn("border", statusBadgeClass[item.status])}>{statusLabel[item.status]}</Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 text-sm text-ink-500">
                        <Badge variant="outline" className="border-ink-200 text-ink-500">
                          <CalendarCheck2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                          {item.time}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          icon={Sparkles}
                          label="Preparar saída"
                          onClick={() => openOrderDetails(item.detail, "prepare-exit")}
                        />
                        <ActionButton
                          icon={CheckCircle2}
                          label="Confirmar check-out"
                          onClick={() => openOrderDetails(item.detail, "confirm-checkout")}
                          variant="secondary"
                        />
                        <ActionButton
                          icon={MessageCircle}
                          label="Pedir avaliação"
                          onClick={() => openOrderDetails(item.detail, "message")}
                          variant="secondary"
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        {shouldRenderSection("stays") && (
          <Section title="Hospedados agora" count={filteredStays.length}>
            {filteredStays.length === 0 ? (
              <EmptyState icon={Dog} title="Hotel vazio" description="Quando alguém estiver hospedado, aparece aqui." />
            ) : (
              <div className="space-y-3">
                {filteredStays.map((item) => {
                  const isSelected = selectedOrder?.id === item.id;

                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "flex flex-col gap-3 rounded-[var(--radius-md)] border border-ink-200/70 bg-surface px-4 py-4 shadow-[var(--shadow-soft-sm)]",
                        isSelected && "border-brand-400 shadow-e2",
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{item.petName}</p>
                          <p className="text-sm text-ink-500">Tutor: {item.tutorName}</p>
                        </div>
                        <Badge className={cn("border", statusBadgeClass.inHouse)}>{statusLabel.inHouse}</Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 text-sm text-ink-500">
                        <Badge variant="outline" className="border-ink-200 text-ink-500">
                          {item.daysHosted} dia{item.daysHosted > 1 ? "s" : ""} hospedado
                        </Badge>
                        {item.medications && (
                          <Badge variant="outline" className="border-ink-200 text-ink-500">
                            Medicação: {item.medications}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          icon={Pencil}
                          label="Adicionar nota"
                          onClick={() => openOrderDetails(item.detail, "add-note")}
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        {shouldRenderSection("pending") && (
          <Section title="Pendentes" count={filteredPending.length}>
            {filteredPending.length === 0 ? (
              <EmptyState icon={AlertCircle} title="Zero pendências" description="Você está em dia com tudo." />
            ) : (
              <div className="space-y-3">
                {filteredPending.map((item) => {
                  const isSelected = selectedOrder?.id === item.id;

                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "flex flex-col gap-3 rounded-[var(--radius-md)] border border-warning/30 bg-warning/5 px-4 py-4 shadow-[var(--shadow-soft-sm)]",
                        isSelected && "border-brand-400 bg-brand-50",
                      )}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{item.tutorName}</p>
                          <p className="text-sm text-ink-600">{item.requestedService}</p>
                        </div>
                        <Badge className={cn("border", statusBadgeClass[item.status])}>{statusLabel[item.status]}</Badge>
                      </div>

                      <div className="flex flex-wrap gap-2 text-sm text-ink-500">
                        <Badge variant="outline" className="border-warning/40 text-warning">
                          Aguardando {item.submittedHoursAgo}h
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <ActionButton
                          icon={CheckCircle2}
                          label="Aprovar"
                          onClick={() => openOrderDetails(item.detail, "approve")}
                        />
                        <ActionButton
                          icon={AlertCircle}
                          label="Recusar"
                          onClick={() => openOrderDetails(item.detail, "reject")}
                          variant="secondary"
                        />
                        <ActionButton
                          icon={MessageCircle}
                          label="Solicitar info"
                          onClick={() => openOrderDetails(item.detail, "request-info")}
                          variant="secondary"
                        />
                        <ActionButton
                          icon={PhoneCall}
                          label="Agendar ligação"
                          onClick={() => openOrderDetails(item.detail, "schedule-call")}
                          variant="secondary"
                        />
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        {shouldRenderSection("manual") && (
          <Section title="Pedidos manuais" count={0}>
            <Card className="flex flex-col items-start gap-3 rounded-[var(--radius-md)] border border-dashed border-brand-200 bg-surface-alt px-4 py-5 text-left shadow-none">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink-900">Crie um pedido manual</p>
                <p className="text-sm text-ink-600">
                  Registro rápido quando o tutor liga ou aparece sem aviso. Tudo integrado ao fluxo.
                </p>
              </div>
              <Button className="rounded-full" onClick={() => setSelectedOrder(null)}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Criar pedido manual
              </Button>
            </Card>
          </Section>
        )}
        <OrderDetailsDrawer
          order={selectedOrder}
          open={isSheetOpen && Boolean(selectedOrder)}
          focusedAction={focusedAction}
          onOpenChange={(open) => {
            if (!open) {
              closeOrderDetails();
            } else if (selectedOrder) {
              setIsSheetOpen(true);
            }
          }}
          onPerformAction={handleSheetAction}
        />
      </main>
    </AppShell>
  );
};

type SectionProps = {
  title: string;
  count: number;
  children: ReactNode;
};

const Section = ({ title, count, children }: SectionProps) => (
  <section className="space-y-4">
    <header className="flex items-center justify-between">
      <div>
        <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
        <p className="text-sm text-ink-500">{count} item{count === 1 ? "" : "s"}</p>
      </div>
    </header>
    {children}
  </section>
);

type EmptyStateProps = {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
};

const EmptyState = ({ icon: Icon, title, description }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-3 rounded-[var(--radius-md)] border border-dashed border-ink-200 bg-surface-alt px-6 py-8 text-center text-sm text-ink-600">
    <Icon className="h-8 w-8 text-brand-400" aria-hidden="true" />
    <div className="space-y-1">
      <p className="text-base font-semibold text-ink-900">{title}</p>
      <p>{description}</p>
    </div>
    <Button variant="outline" className="rounded-full border-brand-200 text-brand-600">
      Compartilhe seu link no Instagram!
    </Button>
  </div>
);

type ActionButtonProps = {
  icon: ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
};

const ActionButton = ({ icon: Icon, label, onClick, variant = "primary" }: ActionButtonProps) => (
  <Button
    onClick={onClick}
    variant={variant === "primary" ? "default" : "secondary"}
    size="sm"
    className={cn(
      "rounded-full",
      variant === "secondary" && "border-ink-200 text-ink-600",
    )}
  >
    <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
    {label}
  </Button>
);

const ACTIONS_CONFIG: Record<SheetAction, { label: string; icon: ComponentType<{ className?: string }>; variant?: "default" | "outline"; tone?: "danger" | "highlight" | "neutral" }> = {
  approve: { label: "Aprovar pedido", icon: CheckCircle2 },
  reject: { label: "Recusar pedido", icon: AlertCircle, variant: "outline", tone: "danger" },
  "confirm-checkin": { label: "Confirmar check-in", icon: ClipboardCheck },
  "confirm-checkout": { label: "Confirmar check-out", icon: CheckCircle2 },
  message: { label: "Enviar mensagem", icon: MessageCircle, variant: "outline" },
  edit: { label: "Editar dados", icon: Pencil, variant: "outline" },
  "request-info": { label: "Solicitar info", icon: FileText, variant: "outline" },
  "schedule-call": { label: "Agendar ligação", icon: PhoneCall, variant: "outline" },
  "add-note": { label: "Adicionar nota", icon: Pencil, variant: "outline" },
  "prepare-exit": { label: "Preparar saída", icon: Sparkles },
};

const ACTIONS_BY_STATUS: Record<BookingStatus, SheetAction[]> = {
  pending: ["approve", "request-info", "schedule-call", "reject"],
  approved: ["confirm-checkin", "message", "edit"],
  inHouse: ["add-note", "message", "confirm-checkout"],
  checkout: ["prepare-exit", "confirm-checkout", "message"],
};

type OrderDetailsDrawerProps = {
  order: OrderDetail | null;
  open: boolean;
  focusedAction: SheetAction | null;
  onOpenChange: (open: boolean) => void;
  onPerformAction: (action: SheetAction) => void;
};

const OrderDetailsDrawer = ({ order, open, focusedAction, onOpenChange, onPerformAction }: OrderDetailsDrawerProps) => {
  if (!order) return null;

  const actions = ACTIONS_BY_STATUS[order.status] ?? [];
  const petNames = order.pets.map((pet) => pet.name).join(" e ");
  const firstName = order.tutor.name.split(" ")[0];
  const phoneHref = `tel:${order.tutor.phone.replace(/[^0-9+]/g, "")}`;
  const messageTemplates = [
    {
      id: "welcome",
      title: "Mensagem de boas-vindas",
      body: `Olá ${firstName}! O ${petNames} já está com a gente e finalizamos o check-in. Qualquer coisa é só me chamar aqui.`,
    },
    {
      id: "checkout",
      title: "Aviso de check-out",
      body: `${petNames} está programado para sair ${order.stay.checkOut}. Podemos preparar algo especial antes da saída?`,
    },
  ];

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="max-h-[92vh] rounded-t-[24px] border border-ink-200 bg-surface">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-xl font-semibold text-ink-900">{order.tutor.name}</DrawerTitle>
          <DrawerDescription className="text-sm text-ink-500">
            {petNames} • {order.stay.checkIn} → {order.stay.checkOut}
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {focusedAction && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-sm text-brand-700">
              <Sparkles className="mt-0.5 h-5 w-5" aria-hidden="true" />
              <div>
                <p className="font-medium">Próxima ação sugerida</p>
                <p>{ACTIONS_CONFIG[focusedAction].label}</p>
              </div>
            </div>
          )}

          <section className="space-y-3 rounded-2xl border border-ink-200 bg-surface-alt px-4 py-4">
            <h3 className="text-sm font-semibold text-ink-900">Contato do tutor</h3>
            <div className="space-y-3 text-sm text-ink-600">
              <p>{order.tutor.phone}</p>
              {order.tutor.email && <p>{order.tutor.email}</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" className="rounded-full" asChild>
                  <a href={phoneHref}>
                    <PhoneCall className="mr-2 h-4 w-4" aria-hidden="true" />
                    Ligar agora
                  </a>
                </Button>
                <Button size="sm" variant="outline" className="rounded-full" asChild>
                  <a href={order.tutor.whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                    WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-sm font-semibold text-ink-900">Pets hospedados</h3>
            <div className="space-y-3">
              {order.pets.map((pet) => (
                <div
                  key={pet.name}
                  className="rounded-2xl border border-ink-200 bg-surface-alt px-4 py-4 text-sm text-ink-600"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-base font-semibold text-ink-900">
                      {pet.name}
                      <span className="ml-2 text-sm text-ink-400">{pet.size}</span>
                    </p>
                    <Badge className={cn("border px-2 text-xs", pet.vaccinesUpToDate ? "bg-success/10 text-success border-success/20" : "bg-warning/15 text-warning border-warning/20")}
                    >
                      {pet.vaccinesUpToDate ? "Vacinas em dia" : "Vacinas pendentes"}
                    </Badge>
                  </div>
                  <p>Raça: {pet.breed}</p>
                  <p>Idade: {pet.age}</p>
                  {pet.notes && <p className="text-ink-500">Obs.: {pet.notes}</p>}
                  {pet.needsMedication && (
                    <Badge variant="outline" className="mt-3 border-info/50 text-info">
                      Medicação necessária
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-sm font-semibold text-ink-900">Notas internas</h3>
            <div className="space-y-2 rounded-2xl border border-ink-200 bg-surface-alt px-4 py-4 text-sm text-ink-600">
              {order.internalNotes.map((note, index) => (
                <div key={note} className="flex items-start gap-2">
                  <span className="mt-0.5 text-xs text-ink-400">{index + 1}.</span>
                  <p>{note}</p>
                </div>
              ))}
              {order.internalNotes.length === 0 && <p className="text-ink-400">Nenhuma nota ainda.</p>}
            </div>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-sm font-semibold text-ink-900">Timeline</h3>
            <div className="space-y-3 rounded-2xl border border-ink-200 bg-surface-alt px-4 py-4">
              {order.timeline.map((event) => (
                <div key={`${event.status}-${event.at}`} className="flex items-start gap-3 text-sm text-ink-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-brand-400" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="font-medium text-ink-900">{event.status}</p>
                    <p>{event.at}</p>
                    <p className="text-ink-400">por {event.actor}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3 pt-6">
            <h3 className="text-sm font-semibold text-ink-900">Templates rápidos</h3>
            <div className="space-y-3">
              {messageTemplates.map((template) => (
                <div
                  key={template.id}
                  className="space-y-3 rounded-2xl border border-ink-200 bg-surface-alt px-4 py-4 text-sm text-ink-600"
                >
                  <p className="font-medium text-ink-900">{template.title}</p>
                  <p>{template.body}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => onPerformAction("message")}
                  >
                    <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                    Enviar via WhatsApp
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <DrawerFooter className="gap-3 border-t border-ink-200 bg-surface-alt/70 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {actions.map((action) => {
            const config = ACTIONS_CONFIG[action];
            const isHighlighted = focusedAction === action;
            const buttonVariant = config.variant === "outline" ? "outline" : "default";

            return (
              <Button
                key={action}
                onClick={() => onPerformAction(action)}
                variant={buttonVariant}
                className={cn(
                  "h-11 justify-between rounded-full",
                  isHighlighted && "border-brand-300 bg-brand-50 text-brand-600 shadow-e1",
                  config.tone === "danger" && "border-danger/40 text-danger hover:bg-danger/10",
                )}
              >
                <span className="flex items-center gap-2">
                  <config.icon className="h-4 w-4" aria-hidden="true" />
                  {config.label}
                </span>
                <ChevronRight className="h-4 w-4 opacity-70" aria-hidden="true" />
              </Button>
            );
          })}
          <DrawerClose asChild>
            <Button variant="ghost" className="rounded-full">
              Fechar
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default TodayDashboard;
