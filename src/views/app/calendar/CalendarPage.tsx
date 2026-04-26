"use client";

import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, addMonths, subMonths, getDaysInMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, CalendarDays, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/domains/hotels";
import { fetchWingsByHotel } from "@/domains/wings";
import { 
  fetchReservations, 
  type ReservationRecord,
  type ReservationStatus,
} from "@/domains/reservations";
import { updateReservationStatusAction, updateReservationStayAction } from "@/domains/reservations/actions";
import { buildCalendarMonthModel } from "./utils";
import type { CalendarStatusFilter } from "./types";
import { CalendarMonthGrid } from "./components/CalendarMonthGrid";
import { CalendarDayAgenda } from "./components/CalendarDayAgenda";
import type { PendingAction, PendingStayAction } from "../reservations/types";
import { StatusChangeDialog } from "../reservations/StatusChangeDialog";
import { StayActionDialog } from "../reservations/StayActionDialog";
import { ReservationDetailsDrawer } from "../reservations/ReservationDetailsDrawer";
import { getCalendarQuickAction } from "./actionRules";

export default function CalendarPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();

  const [visibleMonth, setVisibleMonth] = useState(new Date());
  const [selectedDateIso, setSelectedDateIso] = useState(format(new Date(), "yyyy-MM-dd"));
  const [wingFilter, setWingFilter] = useState<string | "all">("all");
  const [statusFilter, setStatusFilter] = useState<CalendarStatusFilter>("all");
  const [openMobileAgenda, setOpenMobileAgenda] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);

  const { data: hotel, isLoading: loadingHotel } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: ["hotel:wings", hotel?.id],
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  const startDate = useMemo(() => format(startOfMonth(visibleMonth), "yyyy-MM-dd"), [visibleMonth]);
  const endDate = useMemo(() => format(endOfMonth(visibleMonth), "yyyy-MM-dd"), [visibleMonth]);

  const { data: reservations = [], isLoading: loadingReservations } = useQuery({
    queryKey: ["calendar:reservations", hotel?.id, startDate, endDate],
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate,
        endDate,
      }),
    enabled: Boolean(hotel?.id),
  });

  const model = useMemo(() => {
    return buildCalendarMonthModel({
      year: visibleMonth.getFullYear(),
      month: visibleMonth.getMonth() + 1,
      reservations,
      selectedDate: selectedDateIso,
      wingFilter,
      statusFilter,
    });
  }, [visibleMonth, reservations, selectedDateIso, wingFilter, statusFilter]);

  // Status Mutation — uses server action; actor identity derived server-side
  const statusMutation = useMutation({
    mutationFn: async ({ id, target, note }: { id: string; target: ReservationStatus; note?: string | null }) => {
      return updateReservationStatusAction({
        reservationId: id,
        status: target,
        note: note ?? undefined,
      });
    },
    onSuccess: (_, variables) => {
      toast({ title: "Status atualizado", description: "Reserva atualizada com sucesso." });
      queryClient.invalidateQueries({ queryKey: ["calendar:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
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

  // Stay Mutation — uses server action; actor identity derived server-side
  const stayMutation = useMutation({
    mutationFn: async (payload: {
      reservations: ReservationRecord[];
      action: "check_in" | "check_out" | "no_show" | "revert_no_show";
      timestampIso: string;
      note?: string | null;
      checkOutDate?: string;
      finalTotalAmount?: number | null;
    }) => {
      const updates = await Promise.all(
        payload.reservations.map((reservation) =>
          updateReservationStayAction({
            reservationId: reservation.id,
            stayStatus:
              payload.action === "check_in"
                ? "checked_in"
                : payload.action === "check_out"
                ? "checked_out"
                : payload.action === "no_show"
                ? "no_show"
                : "not_arrived",
            actualCheckInAt: payload.action === "check_in" ? payload.timestampIso : undefined,
            actualCheckOutAt: payload.action === "check_out" ? payload.timestampIso : undefined,
            checkInNote: payload.action === "check_in" ? payload.note ?? null : undefined,
            checkOutNote: payload.action === "check_out" ? payload.note ?? null : undefined,
            noShowNote:
              payload.action === "no_show"
                ? payload.note ?? null
                : payload.action === "revert_no_show"
                  ? null
                  : undefined,
            checkOutDate: payload.action === "check_out" ? payload.checkOutDate : undefined,
            finalTotalAmount: payload.action === "check_out" ? payload.finalTotalAmount : undefined,
          }),
        ),
      );
      return updates.filter(Boolean);
    },
    onSuccess: (updatedReservations) => {
      toast({ title: "Estadia atualizada", description: "Check-in/check-out registrado com sucesso." });
      queryClient.invalidateQueries({ queryKey: ["calendar:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      updatedReservations.forEach((updated) => {
        if (updated?.id) {
          queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
        }
      });
      setSelectedReservation((current) => {
        if (!current) return current;
        const updated = updatedReservations.find((item) => item?.id === current.id);
        return updated ? { ...current, ...updated } : current;
      });
    },
    onError: (error) => {
      let title = "Não foi possível atualizar";
      let description = "Tente novamente em instantes.";

      if (error instanceof Error) {
        if (error.message.includes("Transição inválida")) {
          title = "Ação não disponível";
          // Error messages use PT-BR labels from stayStatusMachine — match those, not enum names
          if (error.message.includes("Check-out realizado") && error.message.includes("Aguardando chegada")) {
            description = "Este hóspede ainda não fez check-in. Faça o check-in primeiro.";
          } else if (error.message.includes("Não compareceu") && error.message.includes("Hospedado")) {
            description = "Este hóspede já fez check-in. Use 'check-out' para finalizar a estadia.";
          } else if (error.message.includes("Hospedado") && error.message.includes("Check-out realizado")) {
            description = "Esta estadia já foi encerrada e não pode ser reaberta.";
          } else {
            description = error.message;
          }
        } else {
          description = error.message;
        }
      }

      toast({
        title,
        description,
        variant: "destructive",
        duration: 6000,
      });
    },
    onSettled: () => {
      setPendingStayAction(null);
    },
  });

  const handlePrevMonth = () => {
    const nextMonth = subMonths(visibleMonth, 1);
    setVisibleMonth(nextMonth);
    setSelectedDateIso((prev) => getSyncedDateIso(prev, nextMonth));
  };

  const handleNextMonth = () => {
    const nextMonth = addMonths(visibleMonth, 1);
    setVisibleMonth(nextMonth);
    setSelectedDateIso((prev) => getSyncedDateIso(prev, nextMonth));
  };

  /**
   * When navigating months, ensure selectedDateIso is a valid date within the new month.
   * If the current day number exceeds the new month's length, clamp to the last day.
   */
  const getSyncedDateIso = (selectedIso: string, monthDate: Date) => {
    const prevDay = parseInt(selectedIso.split("-")[2], 10);
    const maxDay = getDaysInMonth(monthDate);
    const clampedDay = Math.min(prevDay, maxDay);
    return format(new Date(monthDate.getFullYear(), monthDate.getMonth(), clampedDay), "yyyy-MM-dd");
  };

  const handleToday = () => {
    const today = new Date();
    setVisibleMonth(today);
    setSelectedDateIso(format(today, "yyyy-MM-dd"));
  };

  const handleSelectDate = (isoDate: string) => {
    setSelectedDateIso(isoDate);
    if (isMobile) {
      setOpenMobileAgenda(true);
    }
  };

  const handleOpenDetails = (reservation: ReservationRecord) => {
    setSelectedReservation(reservation);
  };

  const handleQuickAction = (reservationId: string) => {
    const reservation = reservations.find((r) => r.id === reservationId);
    if (!reservation) return;

    const quickAction = getCalendarQuickAction(reservation, selectedDateIso);
    if (!quickAction) return;

    if (quickAction.kind === "stay") {
      setPendingStayAction({
        reservation,
        action: quickAction.stayAction,
      });
    } else {
      setPendingAction({ reservation, action: quickAction.statusAction });
    }
  };

  const handleConfirmStatusChange = (note?: string | null) => {
    if (!pendingAction) return;
    statusMutation.mutate({
      id: pendingAction.reservation.id,
      target: pendingAction.action.target,
      note: note ?? undefined,
    });
  };

  const handleConfirmStayChange = (payload: {
    action: PendingStayAction["action"];
    timestampIso: string;
    checkOutDate?: string;
    finalTotalAmount?: number | null;
    note?: string | null;
    applyToGroup?: boolean;
  }) => {
    if (!pendingStayAction) return;
    const groupReservations = pendingStayAction.groupReservations ?? [];
    const targets =
      payload.applyToGroup && groupReservations.length > 1
        ? groupReservations
        : [pendingStayAction.reservation];
    stayMutation.mutate({
      reservations: targets,
      action: payload.action,
      timestampIso: payload.timestampIso,
      checkOutDate: payload.checkOutDate,
      finalTotalAmount: payload.finalTotalAmount,
      note: payload.note,
    });
  };

  const isLoading = loadingHotel || loadingWings || loadingReservations;

  const monthYearLabel = format(visibleMonth, "MMMM yyyy", { locale: ptBR });

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-28 pt-6 lg:px-8 lg:py-10">
      {/* Header */}
      <header className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-ink-500 text-xs font-medium uppercase tracking-wider">
          <CalendarDays className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          Calendário de Reservas
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Month Navigation */}
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-ink-900 capitalize min-w-[140px]">
              {monthYearLabel}
            </h1>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleToday}
                className="ml-2"
              >
                Hoje
              </Button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 text-sm text-ink-500">
              <Filter className="h-4 w-4" />
              <span className="hidden sm:inline">Filtros:</span>
            </div>

            {/* Wing Filter */}
            <Select value={wingFilter} onValueChange={setWingFilter}>
              <SelectTrigger className="w-[140px]" aria-label="Filtrar por ala">
                <SelectValue placeholder="Todas as alas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as alas</SelectItem>
                {wings.map((wing) => (
                  <SelectItem key={wing.id} value={wing.id}>
                    {wing.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as CalendarStatusFilter)}>
              <SelectTrigger className="w-[160px]" aria-label="Filtrar por status">
                <SelectValue placeholder="Todos os status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="pending_owner_confirmation">Pendentes</SelectItem>
                <SelectItem value="confirmed">Confirmadas</SelectItem>
                <SelectItem value="owner_contacted">Contatados</SelectItem>
                <SelectItem value="declined">Recusadas</SelectItem>
                <SelectItem value="cancelled">Canceladas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full max-w-md" />
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 42 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      {!isLoading && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:gap-6">
          {/* Calendar Grid */}
          <div className="bg-white rounded-xl border border-ink-200 p-4 lg:p-6">
            <CalendarMonthGrid
              days={model.days}
              onSelectDate={handleSelectDate}
            />
          </div>

          {/* Day Agenda - Desktop: always show aside | Mobile: show in drawer */}
          {isMobile ? (
            <CalendarDayAgenda
              selectedDateIso={selectedDateIso}
              openMobile={openMobileAgenda}
              onOpenMobileChange={setOpenMobileAgenda}
              reservations={model.selectedDayReservations}
              onOpenDetails={handleOpenDetails}
              onQuickAction={handleQuickAction}
            />
          ) : (
            <div className="hidden lg:block">
              <div className="bg-white rounded-xl border border-ink-200 h-full min-h-[400px]">
                <CalendarDayAgenda
                  selectedDateIso={selectedDateIso}
                  openMobile={openMobileAgenda}
                  onOpenMobileChange={setOpenMobileAgenda}
                  reservations={model.selectedDayReservations}
                  onOpenDetails={handleOpenDetails}
                  onQuickAction={handleQuickAction}
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* Dialogs */}
      <ReservationDetailsDrawer
        reservation={selectedReservation}
        onClose={() => setSelectedReservation(null)}
        onActionSelect={(reservation, action) => setPendingAction({ reservation, action })}
        onStayActionSelect={(reservation, action) => setPendingStayAction({ reservation, action })}
        onEditWing={() => { /* Calendar view doesn't support wing editing */ }}
        onEditDates={() => { /* Calendar view doesn't support date editing */ }}
        onEditPets={() => { /* Calendar view doesn't support pet editing */ }}
        isUpdating={statusMutation.isPending}
        isStayUpdating={stayMutation.isPending}
        isEditingDetails={false}
      />

      <StatusChangeDialog
        pendingAction={pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmStatusChange}
        isSubmitting={statusMutation.isPending}
      />

      <StayActionDialog
        pendingAction={pendingStayAction}
        onClose={() => setPendingStayAction(null)}
        onConfirm={handleConfirmStayChange}
        isSubmitting={stayMutation.isPending}
      />
    </main>
  );
}
