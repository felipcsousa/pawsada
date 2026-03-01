"use client";

import { useState, useMemo } from "react";
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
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
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import { fetchWingsByHotel } from "@/lib/supabase/wings";
import { fetchReservations, type ReservationRecord } from "@/lib/supabase/reservations";
import { buildCalendarMonthModel } from "./calendar/utils";
import type { CalendarStatusFilter } from "./calendar/types";
import { CalendarMonthGrid } from "./calendar/components/CalendarMonthGrid";
import { CalendarDayAgenda } from "./calendar/components/CalendarDayAgenda";

export default function CalendarPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [visibleMonth, setVisibleMonth] = useState(new Date());
  const [selectedDateIso, setSelectedDateIso] = useState(format(new Date(), "yyyy-MM-dd"));
  const [wingFilter, setWingFilter] = useState<string | "all">("all");
  const [statusFilter, setStatusFilter] = useState<CalendarStatusFilter>("all");
  const [openMobileAgenda, setOpenMobileAgenda] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);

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

  const handlePrevMonth = () => {
    setVisibleMonth((prev) => subMonths(prev, 1));
  };

  const handleNextMonth = () => {
    setVisibleMonth((prev) => addMonths(prev, 1));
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
    // TODO: Open details drawer/dialog
    toast({
      title: "Detalhes da reserva",
      description: `${reservation.tutor_name} - ${reservation.pet_count} pets`,
    });
  };

  const handleQuickAction = (reservationId: string) => {
    // TODO: Implement quick actions (check-in/check-out)
    toast({
      title: "Ação rápida",
      description: `Reserva ${reservationId}`,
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
    </main>
  );
}
