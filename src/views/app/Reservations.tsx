"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, format, formatDistanceStrict, parseISO, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Filter, Phone, User, CalendarDays, PawPrint, MapPin, MessageSquare, CheckCircle2, Clock3, XCircle, AlertTriangle, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import { fetchWingsByHotel, type WingWithRelations } from "@/lib/supabase/wings";
import {
  fetchReservations,
  fetchReservationEvents,
  updateReservationStatus,
  type ReservationRecord,
  type ReservationStatus,
} from "@/lib/supabase/reservations";
import { cn } from "@/lib/utils";

type ReservationFilterKey = "pending" | "contacted" | "confirmed" | "closed" | "all";

type ReservationFilter = {
  key: ReservationFilterKey;
  label: string;
  helper: string;
  statuses: ReservationStatus[];
};

const RESERVATION_FILTERS: ReservationFilter[] = [
  {
    key: "pending",
    label: "Novos pedidos",
    helper: "Aguardam resposta do hotel",
    statuses: ["pending_owner_confirmation"],
  },
  {
    key: "contacted",
    label: "Contato realizado",
    helper: "Tutor foi acionado",
    statuses: ["owner_contacted"],
  },
  {
    key: "confirmed",
    label: "Confirmados",
    helper: "Prontos para check-in",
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

const STATUS_META: Record<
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
    description: "Tutor desistiu",
  },
};

const SOURCE_LABEL: Record<string, string> = {
  public_form: "Site / Formulário",
  internal: "Criado no painel",
  imported: "Importado",
};

type PetDetail = {
  species?: string;
  count?: number;
};

type ReservationAction = {
  target: ReservationStatus;
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  icon: React.ElementType;
  requiresNote?: boolean;
  noteLabel?: string;
  warning?: string;
};

type PendingAction = {
  reservation: ReservationRecord;
  action: ReservationAction;
};

type ReservationListItem =
  | { type: "single"; reservation: ReservationRecord }
  | { type: "group"; groupId: string; reservations: ReservationRecord[] };

const STATUS_ACTIONS: Partial<Record<ReservationStatus, ReservationAction[]>> = {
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

const DEFAULT_RANGE_DAYS = 60;

export default function ReservationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ReservationFilterKey>("all");
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const today = useMemo(() => new Date(), []);
  const startIso = useMemo(
    () => subDays(today, 7).toISOString().slice(0, 10),
    [today],
  );
  const endIso = useMemo(
    () => addDays(today, DEFAULT_RANGE_DAYS).toISOString().slice(0, 10),
    [today],
  );

  const { data: hotel, isLoading: loadingHotel } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [] } = useQuery({
    queryKey: ["hotel:wings", hotel?.id],
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  const {
    data: reservations = [],
    isLoading: loadingReservations,
  } = useQuery({
    queryKey: ["hotel:reservations", hotel?.id, startIso, endIso],
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: startIso,
        endDate: endIso,
      }),
    enabled: Boolean(hotel?.id),
  });

  const wingMap = useMemo(() => {
    const map = new Map<string, WingWithRelations>();
    wings.forEach((wing) => map.set(wing.id, wing));
    return map;
  }, [wings]);

  const filterDefinition = RESERVATION_FILTERS.find((filter) => filter.key === statusFilter) ?? RESERVATION_FILTERS[0];

  const filteredReservations = useMemo(() => {
    if (!filterDefinition.statuses.length) return reservations;
    return reservations.filter((reservation) => filterDefinition.statuses.includes(reservation.status));
  }, [reservations, filterDefinition]);

  const reservationItems = useMemo<ReservationListItem[]>(() => {
    if (!filteredReservations.length) return [];

    const grouped = filteredReservations.reduce<Map<string, ReservationRecord[]>>((map, reservation) => {
      if (!reservation.allocation_group_id) return map;
      const group = map.get(reservation.allocation_group_id) ?? [];
      group.push(reservation);
      map.set(reservation.allocation_group_id, group);
      return map;
    }, new Map());

    grouped.forEach((group) => {
      group.sort((a, b) => a.check_in_date.localeCompare(b.check_in_date));
    });

    const processedGroups = new Set<string>();
    return filteredReservations.reduce<ReservationListItem[]>((items, reservation) => {
      const groupId = reservation.allocation_group_id;
      if (groupId) {
        const members = grouped.get(groupId) ?? [];
        if (members.length > 1) {
          if (processedGroups.has(groupId)) {
            return items;
          }
          processedGroups.add(groupId);
          items.push({ type: "group", groupId, reservations: members });
          return items;
        }
      }
      items.push({ type: "single", reservation });
      return items;
    }, []);
  }, [filteredReservations]);

  const filterCounts = useMemo(() => {
    const counts: Record<ReservationFilterKey, number> = {
      pending: 0,
      contacted: 0,
      confirmed: 0,
      closed: 0,
      all: reservations.length,
    };

    reservations.forEach((reservation) => {
      switch (reservation.status) {
        case "pending_owner_confirmation":
          counts.pending += 1;
          break;
        case "owner_contacted":
          counts.contacted += 1;
          break;
        case "confirmed":
          counts.confirmed += 1;
          break;
        case "declined":
        case "cancelled":
          counts.closed += 1;
          break;
        default:
          break;
      }
    });

    counts.all = reservations.length;
    return counts;
  }, [reservations]);

  const stats = useMemo(() => {
    const upcomingCheckins = reservations.filter((reservation) => {
      if (reservation.status !== "confirmed") return false;
      const daysUntil = differenceInCalendarDays(parseISO(reservation.check_in_date), today);
      return daysUntil >= 0 && daysUntil <= 3;
    }).length;

    return {
      pending: filterCounts.pending,
      contacted: filterCounts.contacted,
      confirmed: filterCounts.confirmed,
      upcomingCheckins,
    };
  }, [reservations, filterCounts, today]);

  const statusMutation = useMutation({
    mutationFn: ({ id, target, note }: { id: string; target: ReservationStatus; note?: string | null }) =>
      updateReservationStatus({
        id,
        status: target,
        note: note ?? undefined,
        actorId: user?.id ?? null,
        actorName: user?.user_metadata?.full_name ?? user?.email ?? null,
        actorEmail: user?.email ?? null,
      }),
    onSuccess: (_, variables) => {
      toast({ title: "Status atualizado", description: "O tutor será informado manualmente pelo hotel." });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({ queryKey: ["reservation:events", variables.id] });
      setSelectedReservation((current) =>
        current && current.id === variables.id ? { ...current, status: variables.target } : current,
      );
    },
    onError: (error) => {
      toast({
        title: "Não foi possível atualizar",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setPendingAction(null);
    },
  });

  const handleActionSelection = (reservation: ReservationRecord, action: ReservationAction) => {
    setPendingAction({ reservation, action });
  };

  const handleOpenReservationDetails = (reservation: ReservationRecord) => {
    setSelectedReservation(reservation);
  };

  const handleConfirmStatusChange = (note?: string | null) => {
    if (!pendingAction) return;
    statusMutation.mutate({
      id: pendingAction.reservation.id,
      target: pendingAction.action.target,
      note: note ?? undefined,
    });
  };

  const isLoading = loadingHotel || loadingReservations;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-10 pt-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-ink-500 text-sm">
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          Pipeline de pedidos
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-ink-900">Reservas</h1>
            <p className="text-sm text-ink-500">Confirme, acompanhe e feche os pedidos recebidos pelo site.</p>
          </div>
          <div className="text-xs text-ink-400">
            Janela {formatDisplayDate(startIso)} – {formatDisplayDate(endIso)}
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatsCard
          title="Novos pedidos"
          value={stats.pending}
          helper="Aguardando resposta"
          icon={Clock3}
        />
        <StatsCard
          title="Em negociação"
          value={stats.contacted}
          helper="Tutor já foi contatado"
          icon={MessageSquare}
        />
        <StatsCard
          title="Confirmados"
          value={stats.confirmed}
          helper={
            stats.upcomingCheckins
              ? `${stats.upcomingCheckins} check-in${stats.upcomingCheckins > 1 ? "s" : ""} até 3 dias`
              : "Sem chegadas próximas"
          }
          icon={CheckCircle2}
        />
      </section>

      <section className="rounded-3xl border border-ink-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Filtrar por etapa</p>
            <p className="text-sm text-ink-400">{filterDefinition.helper}</p>
          </div>
          <Filter className="h-5 w-5 text-ink-400" aria-hidden="true" />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {RESERVATION_FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setStatusFilter(filter.key)}
              className={cn(
                "rounded-2xl border px-3 py-2 text-left transition hover:border-ink-300",
                filter.key === statusFilter
                  ? "border-brand-300 bg-brand-50 text-brand-700 shadow-sm"
                  : "border-ink-200 text-ink-500",
              )}
            >
              <p className="text-sm font-semibold">{filter.label}</p>
              <p className="text-xs text-ink-400">{formatFilterCount(filterCounts[filter.key])}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="flex-1 rounded-3xl border border-ink-200 bg-white p-4 shadow-sm md:p-6">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={`reservation-skeleton-${index}`} className="rounded-2xl border border-ink-100 p-4">
                <Skeleton className="h-4 w-1/4 rounded-full" />
                <Skeleton className="mt-3 h-6 w-2/5 rounded-full" />
                <div className="mt-4 space-y-2">
                  <Skeleton className="h-3 w-3/5 rounded-full" />
                  <Skeleton className="h-3 w-2/5 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : reservationItems.length ? (
          <div className="space-y-4">
            {reservationItems.map((item) =>
              item.type === "group" ? (
                <ReservationGroupCard
                  key={item.groupId}
                  groupId={item.groupId}
                  reservations={item.reservations}
                  wingMap={wingMap}
                  onOpenDetails={handleOpenReservationDetails}
                  onActionSelect={handleActionSelection}
                  isMutating={statusMutation.isPending}
                  mutatingReservationId={statusMutation.variables?.id ?? null}
                />
              ) : (
                <ReservationCard
                  key={item.reservation.id}
                  reservation={item.reservation}
                  wing={item.reservation.wing_id ? wingMap.get(item.reservation.wing_id) : undefined}
                  onOpenDetails={() => handleOpenReservationDetails(item.reservation)}
                  onActionSelect={handleActionSelection}
                  isUpdating={statusMutation.isPending && statusMutation.variables?.id === item.reservation.id}
                />
              )
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
            <ClipboardList className="h-12 w-12 text-brand-400" aria-hidden="true" />
            <p>
              Nenhum pedido em&nbsp;
              <span className="font-semibold text-ink-700">{filterDefinition.label.toLowerCase()}</span> para o período
              selecionado.
            </p>
            <p className="text-xs text-ink-400">Pedidos anteriores continuam disponíveis em relatórios futuros.</p>
          </div>
        )}
      </section>

      <ReservationDetailsDrawer
        reservation={selectedReservation}
        wing={selectedReservation?.wing_id ? wingMap.get(selectedReservation.wing_id) : undefined}
        onClose={() => setSelectedReservation(null)}
        onActionSelect={handleActionSelection}
        isUpdating={statusMutation.isPending}
      />
      <StatusChangeDialog
        pendingAction={pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmStatusChange}
        isSubmitting={statusMutation.isPending}
      />
    </main>
  );
}

function ReservationCard({
  reservation,
  wing,
  onOpenDetails,
  onActionSelect,
  isUpdating,
  variant = "default",
}: {
  reservation: ReservationRecord;
  wing?: WingWithRelations;
  onOpenDetails: () => void;
  onActionSelect: (reservation: ReservationRecord, action: ReservationAction) => void;
  isUpdating: boolean;
  variant?: "default" | "nested";
}) {
  const statusInfo = STATUS_META[reservation.status];
  const holdAlert = getHoldAlert(reservation.hold_expires_at);
  const availableActions = STATUS_ACTIONS[reservation.status] ?? [];
  const cardClasses = cn(
    "rounded-2xl border border-ink-100 p-4 shadow-[var(--shadow-soft-sm)] hover:border-brand-200 hover:shadow-e2 transition",
    variant === "nested" && "bg-ink-50/70 shadow-none border-ink-100 hover:border-brand-200/60",
  );

  return (
    <Card className={cardClasses}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge className={cn("border text-xs font-semibold", statusInfo.badgeClass)}>{statusInfo.label}</Badge>
          <span className="text-xs text-ink-500">{statusInfo.description}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-400">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDateRange(reservation.check_in_date, reservation.check_out_date)}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <p className="text-lg font-semibold text-ink-900">{reservation.tutor_name}</p>
          <p className="text-sm text-ink-500">
            {reservation.pet_count} pet{reservation.pet_count > 1 ? "s" : ""} • {formatPetSummary(reservation.pet_details)}
          </p>
          {wing && (
            <p className="text-xs text-ink-400">Ala sugerida: {wing.name}</p>
          )}
          {reservation.notes && (
            <p className="text-xs text-ink-500 line-clamp-2">Tutor: {reservation.notes}</p>
          )}
          {holdAlert && (
            <p className={cn("text-xs font-semibold", holdAlert.variant === "danger" ? "text-destructive" : "text-amber-600")}>
              {holdAlert.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 text-sm text-ink-500 lg:text-right">
          {reservation.total_amount && (
            <p className="text-ink-900 font-semibold">{formatCurrencyBRL(reservation.total_amount)}</p>
          )}
          <div className="flex flex-wrap items-center gap-1 lg:justify-end">
            <Badge variant="outline">{SOURCE_LABEL[reservation.source] ?? "Outro canal"}</Badge>
            {wing?.allowed_species?.length ? (
              <Badge variant="secondary" className="bg-ink-50 text-ink-600">
                {wing.allowed_species.join(" / ")}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {availableActions.map((action) => (
          <Button
            key={action.target}
            size="sm"
            variant={action.variant}
            onClick={() => onActionSelect(reservation, action)}
            disabled={isUpdating}
            className="rounded-full"
          >
            <action.icon className="mr-2 h-4 w-4" aria-hidden="true" />
            {action.label}
          </Button>
        ))}
        <Button size="sm" variant="ghost" onClick={onOpenDetails} className="rounded-full text-ink-600">
          Ver detalhes
        </Button>
      </div>
    </Card>
  );
}

function ReservationGroupCard({
  groupId,
  reservations,
  wingMap,
  onOpenDetails,
  onActionSelect,
  isMutating,
  mutatingReservationId,
}: {
  groupId: string;
  reservations: ReservationRecord[];
  wingMap: Map<string, WingWithRelations>;
  onOpenDetails: (reservation: ReservationRecord) => void;
  onActionSelect: (reservation: ReservationRecord, action: ReservationAction) => void;
  isMutating: boolean;
  mutatingReservationId: string | null;
}) {
  const segments = [...reservations].sort((a, b) => a.check_in_date.localeCompare(b.check_in_date));
  const primary = segments[0];
  const totalPets = segments.reduce((sum, reservation) => sum + reservation.pet_count, 0);
  const startDate = segments.reduce((min, reservation) => (reservation.check_in_date < min ? reservation.check_in_date : min), segments[0].check_in_date);
  const endDate = segments.reduce((max, reservation) => (reservation.check_out_date > max ? reservation.check_out_date : max), segments[0].check_out_date);

  return (
    <Card className="rounded-3xl border border-ink-100 bg-brand-50/40 p-4 shadow-[var(--shadow-soft-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Pedido multi-ala</p>
          <p className="text-lg font-semibold text-ink-900">{primary.tutor_name}</p>
          <p className="text-xs text-ink-500">
            {segments.length} ala{segments.length > 1 ? "s" : ""} • {totalPets} pet{totalPets > 1 ? "s" : ""}
          </p>
        </div>
        <div className="text-right text-xs text-ink-500">
          <p>{formatDateRange(startDate, endDate)}</p>
          <p className="text-ink-400">Grupo {groupId.slice(0, 8)}</p>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {segments.map((reservation) => (
          <ReservationCard
            key={reservation.id}
            reservation={reservation}
            wing={reservation.wing_id ? wingMap.get(reservation.wing_id) : undefined}
            onOpenDetails={() => onOpenDetails(reservation)}
            onActionSelect={onActionSelect}
            isUpdating={isMutating && mutatingReservationId === reservation.id}
            variant="nested"
          />
        ))}
      </div>
    </Card>
  );
}

function ReservationDetailsDrawer({
  reservation,
  wing,
  onClose,
  onActionSelect,
  isUpdating,
}: {
  reservation: ReservationRecord | null;
  wing?: WingWithRelations;
  onClose: () => void;
  onActionSelect: (reservation: ReservationRecord, action: ReservationAction) => void;
  isUpdating: boolean;
}) {
  const open = Boolean(reservation);
  const reservationId = reservation?.id ?? null;
  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: ["reservation:events", reservationId],
    queryFn: () => fetchReservationEvents(reservationId!),
    enabled: Boolean(reservationId),
  });
  if (!reservation) return null;

  const statusInfo = STATUS_META[reservation.status];
  const holdAlert = getHoldAlert(reservation.hold_expires_at);
  const actions = STATUS_ACTIONS[reservation.status] ?? [];
  const nights = getNightCount(reservation.check_in_date, reservation.check_out_date);

  return (
    <Drawer open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DrawerContent className="max-h-[90vh] min-h-[60vh] rounded-t-3xl bg-white">
        <div className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto px-6 py-6">
          <DrawerHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-ink-500">Pedido #{reservation.id.slice(0, 8)}</p>
                <DrawerTitle className="text-ink-900 text-2xl">{reservation.tutor_name}</DrawerTitle>
              </div>
              <Badge className={cn("border text-xs font-semibold", statusInfo.badgeClass)}>{statusInfo.label}</Badge>
            </div>
            <p className="text-sm text-ink-500">{statusInfo.description}</p>
          </DrawerHeader>

          {holdAlert && (
            <div
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm",
                holdAlert.variant === "danger"
                  ? "border-destructive/40 bg-destructive/5 text-destructive"
                  : "border-amber-200 bg-amber-50 text-amber-800",
              )}
            >
              {holdAlert.message}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <InfoBlock
              icon={CalendarDays}
              title="Período"
              description={formatDateRange(reservation.check_in_date, reservation.check_out_date)}
              helper={`${nights} noite${nights > 1 ? "s" : ""} • ${reservation.pet_count} pet${reservation.pet_count > 1 ? "s" : ""}`}
            />
            <InfoBlock
              icon={MapPin}
              title="Ala sugerida"
              description={wing?.name ?? "Não atribuída"}
              helper={wing?.allowed_species?.join(" / ")}
            />
            <InfoBlock
              icon={PawPrint}
              title="Pets informados"
              description={formatPetSummary(reservation.pet_details)}
              helper={`${reservation.pet_count} no total`}
            />
            <InfoBlock
              icon={ClipboardList}
              title="Origem"
              description={SOURCE_LABEL[reservation.source] ?? "Outro canal"}
              helper={`Criado em ${formatDisplayDate(reservation.created_at)}`}
            />
            <InfoBlock
              icon={User}
              title="Tutor"
              description={reservation.tutor_name}
              helper={reservation.tutor_email ?? "Sem e-mail"}
            />
            <InfoBlock
              icon={Phone}
              title="WhatsApp"
              description={formatWhatsapp(reservation.tutor_whatsapp)}
              helper="Clique para abrir conversa"
              action={
                <Button
                  asChild
                  size="sm"
                  variant="secondary"
                  className="rounded-full text-xs"
                >
                  <a
                    href={`https://wa.me/55${reservation.tutor_whatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Abrir chat
                  </a>
                </Button>
              }
            />
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Histórico da reserva</p>
            {loadingEvents ? (
              <div className="mt-3 space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={`event-skeleton-${index}`} className="space-y-2 rounded-xl border border-ink-50 p-3">
                    <Skeleton className="h-4 w-1/3 rounded-full" />
                    <Skeleton className="h-3 w-1/2 rounded-full" />
                    <Skeleton className="h-3 w-4/5 rounded-full" />
                  </div>
                ))}
              </div>
            ) : events.length ? (
              <ul className="mt-3 space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="rounded-xl border border-ink-100 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-ink-900">{STATUS_META[event.status]?.label ?? event.status}</div>
                      <span className="text-xs text-ink-400">{formatDisplayDateTime(event.created_at)}</span>
                    </div>
                    <p className="text-xs text-ink-500">
                      Atualizado por {formatEventActor(event.actor_name, event.actor_email)}
                    </p>
                    {event.note && <p className="mt-2 text-sm text-ink-700">{event.note}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-ink-400">Nenhuma interação registrada ainda.</p>
            )}
          </div>

          {reservation.notes && (
            <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Observações do tutor</p>
              <p className="mt-2 text-sm text-ink-700 whitespace-pre-line">{reservation.notes}</p>
            </div>
          )}

          {reservation.total_amount && (
            <div className="rounded-2xl border border-ink-100 bg-ink-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Cotação estimada</p>
              <p className="mt-2 text-xl font-semibold text-ink-900">{formatCurrencyBRL(reservation.total_amount)}</p>
              <p className="text-xs text-ink-400">Valor informado ao tutor ao enviar o pedido.</p>
            </div>
          )}
        </div>
        <DrawerFooter className="border-t border-ink-100 bg-white px-6 py-4">
          {actions.length ? (
            <div className="flex flex-wrap gap-3">
              {actions.map((action) => (
                <Button
                  key={action.target}
                  variant={action.variant}
                  className="flex-1 rounded-full min-w-[140px]"
                  onClick={() => onActionSelect(reservation, action)}
                  disabled={isUpdating}
                >
                  <action.icon className="mr-2 h-4 w-4" aria-hidden="true" />
                  {action.label}
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-400">Não há ações disponíveis para este status.</p>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

function StatusChangeDialog({
  pendingAction,
  onClose,
  onConfirm,
  isSubmitting,
}: {
  pendingAction: PendingAction | null;
  onClose: () => void;
  onConfirm: (note?: string | null) => void;
  isSubmitting: boolean;
}) {
  const [note, setNote] = useState("");

  useEffect(() => {
    setNote("");
  }, [pendingAction]);

  const requiresNote = pendingAction?.action.requiresNote ?? false;
  const targetStatus = pendingAction ? STATUS_META[pendingAction.action.target] : null;
  const disableSubmit = isSubmitting || (requiresNote && !note.trim());

  return (
    <Dialog open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      {pendingAction ? (
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{pendingAction.action.label}</DialogTitle>
            <DialogDescription>
              O pedido de {pendingAction.reservation.tutor_name} ficará marcado como{" "}
              <span className="font-semibold text-ink-900">{targetStatus?.label}</span>.{" "}
              {targetStatus?.description}
            </DialogDescription>
          </DialogHeader>

          {pendingAction.action.warning ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {pendingAction.action.warning}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="status-note">
              {pendingAction.action.noteLabel ?? "Nota interna"}
              {!requiresNote ? " (opcional)" : ""}
            </Label>
            <Textarea
              id="status-note"
              rows={4}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Registre o contexto para os demais membros do time."
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              className="rounded-full"
              onClick={() => onConfirm(note.trim() ? note.trim() : null)}
              disabled={disableSubmit}
            >
              {isSubmitting ? "Atualizando..." : pendingAction.action.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function StatsCard({
  title,
  value,
  helper,
  icon: Icon,
}: {
  title: string;
  value: number;
  helper: string;
  icon: React.ElementType;
}) {
  return (
    <Card className="rounded-2xl border border-ink-100 bg-white p-4 shadow-[var(--shadow-soft-sm)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{value}</p>
          <p className="text-xs text-ink-400">{helper}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </Card>
  );
}

function InfoBlock({
  icon: Icon,
  title,
  description,
  helper,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  helper?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-ink-100 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
        <Icon className="h-4 w-4 text-brand-500" aria-hidden="true" />
        {title}
      </div>
      <p className="mt-2 text-sm font-semibold text-ink-900">{description}</p>
      {helper && <p className="text-xs text-ink-400">{helper}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

function formatDateRange(startIso: string, endIso: string) {
  const startDate = format(parseISO(startIso), "dd MMM", { locale: ptBR });
  const endDate = format(parseISO(endIso), "dd MMM", { locale: ptBR });
  return `${startDate} – ${endDate}`;
}

function formatDisplayDate(isoDate: string) {
  return format(parseISO(isoDate), "dd/MM/yyyy", { locale: ptBR });
}

function formatDisplayDateTime(isoDate: string) {
  return format(parseISO(isoDate), "dd/MM/yyyy HH:mm", { locale: ptBR });
}

function formatPetSummary(details: unknown) {
  const parsed = Array.isArray(details) ? (details as PetDetail[]) : [];
  if (!parsed.length) return "Espécies não informadas";
  return parsed
    .map((item) => `${item.count ?? 1} ${item.species === "cat" ? "gato(s)" : "cão(ães)"}`)
    .join(" · ");
}

function formatCurrencyBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
}

function formatWhatsapp(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return value;
  return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
}

function getHoldAlert(isoDate: string | null) {
  if (!isoDate) return null;
  const target = parseISO(isoDate);
  const now = new Date();
  const expired = target.getTime() < now.getTime();
  const message = expired
    ? "O prazo de retenção venceu. Atualize ou libere a vaga."
    : `Segure a vaga por mais ${formatDistanceStrict(now, target, { locale: ptBR })}.`;
  return { message, variant: expired ? "danger" : "warning" } as const;
}

function getNightCount(checkInIso: string, checkOutIso: string) {
  const diff = differenceInCalendarDays(parseISO(checkOutIso), parseISO(checkInIso));
  return Math.max(1, diff || 1);
}

function formatFilterCount(value: number | undefined) {
  const count = value ?? 0;
  return `${count} pedido${count === 1 ? "" : "s"}`;
}

function formatEventActor(name?: string | null, email?: string | null) {
  if (name) return name;
  if (email) return email;
  return "Sistema";
}
