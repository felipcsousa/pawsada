"use client";
import { useMemo, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Circle, CheckCircle2 } from "lucide-react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { DashboardHeader } from "./dashboard/DashboardHeader";
import { StatsHero } from "./dashboard/StatsHero";
import { KpiGrid } from "./dashboard/KpiGrid";
import { TimelineCarousel } from "./dashboard/TimelineCarousel";
import { ActivityFeed } from "./dashboard/ActivityFeed";
import { OccupancyChart } from "./dashboard/OccupancyChart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/domains/hotels";
import { fetchWingsByHotel } from "@/domains/wings";
import { fetchHotelActivity, fetchReservations, updateReservationStay, type ReservationRecord } from "@/domains/reservations";
import { buildWingCalendar, createCapacityContext } from "@/domains/reservations";
import { type WingAvailabilityPayload } from "@/domains/reservations";
import { getAvailabilityWindow } from "@/domains/reservations";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { useOnboardingExperience } from "@/contexts/OnboardingExperienceContext";
import { cn } from "@/lib/utils";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { buildActivityFeedItems, buildWeeklyOccupancyChartData, getActivitySinceIso, getWeekRangeForToday } from "./today/utils";
import { PendingStayAction, SignaturePayload } from "./reservations/types";
import { StayActionDialog } from "./reservations/StayActionDialog";
import Analytics from "@/lib/analytics";
import { format } from "date-fns";

// Optimize: Lazy load heavy interactive components to reduce initial bundle size
const NewReservationDrawer = dynamic(() =>
  import("./today/NewReservationDrawer").then((mod) => mod.NewReservationDrawer)
);
const QuickCheckinDialog = dynamic(() =>
  import("./today/QuickCheckinDialog").then((mod) => mod.QuickCheckinDialog)
);

// MOCK DATA - Substituir por dados reais da API depois
const MOCK_TIMELINE = [
  { id: "1", time: "14:00", type: "checkin" as const, petName: "Thor", tutorName: "Lia Fernandes", petSize: "M" },
  { id: "2", time: "15:30", type: "checkout" as const, petName: "Luna", tutorName: "Rafael Moura", petSize: "P" },
  { id: "3", time: "16:00", type: "checkin" as const, petName: "Milo", tutorName: "Bruna Lins", petSize: "G" },
  { id: "4", time: "18:00", type: "checkin" as const, petName: "Bob", tutorName: "Carlos Silva", petSize: "P" },
];

const TodayDashboard = () => {
  const { user } = useAuth();
  const { toast: hookToast } = useToast();
  const queryClient = useQueryClient();
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [hasNewBookingOpened, setHasNewBookingOpened] = useState(false);
  const [isQuickCheckinOpen, setIsQuickCheckinOpen] = useState(false);
  const [hasQuickCheckinOpened, setHasQuickCheckinOpened] = useState(false);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);
  const { startIso: weekStartIso, endIso: weekEndIso } = useMemo(() => getWeekRangeForToday(), []);

  // Keep components mounted after first open to preserve exit animations and state
  useEffect(() => {
    if (isNewBookingOpen && !hasNewBookingOpened) {
      setHasNewBookingOpened(true);
    }
  }, [isNewBookingOpen, hasNewBookingOpened]);

  useEffect(() => {
    if (isQuickCheckinOpen && !hasQuickCheckinOpened) {
      setHasQuickCheckinOpened(true);
    }
  }, [isQuickCheckinOpen, hasQuickCheckinOpened]);
  const activitySinceIso = useMemo(() => getActivitySinceIso(), []);
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;
  const reservationRangeStartIso = useMemo(
    () => (weekStartIso < availabilityStartIso ? weekStartIso : availabilityStartIso),
    [weekStartIso, availabilityStartIso],
  );

  const capacityContext = useMemo(
    () => createCapacityContext(reservationRangeStartIso, availabilityEndIso),
    [reservationRangeStartIso, availabilityEndIso],
  );

  const {
    hotel: onboardingHotel,
    hasDraft,
    hasPublishedHotel,
    loading: onboardingStatusLoading,
    tasks: onboardingTasks,
    readyToPublish,
    error: onboardingStatusError,
    refetch: refetchOnboardingStatus,
  } = useOnboardingStatus();
  const { openOnboardingModal } = useOnboardingExperience();
  const setCurrentOnboardingStep = useOnboardingStore((state) => state.setCurrentStep);
  const shouldShowOnboardingBanner =
    !onboardingStatusLoading && !hasPublishedHotel && !onboardingStatusError;
  const bannerTitle = readyToPublish
    ? "Tudo pronto para publicar"
    : hasDraft
      ? "Retome de onde parou"
      : "Complete seu cadastro em 3 passos";
  const bannerDescription = readyToPublish
    ? "Revise os dados e publique sua página para liberar reservas."
    : hasDraft
      ? "Finalize os itens abaixo para publicar sua página pública."
      : "Preencha as informações essenciais para liberar reservas e a página pública.";

  const { data: hotelRecord } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: ["hotel:wings", hotelRecord?.id, "active"],
    queryFn: () => fetchWingsByHotel(hotelRecord!.id, undefined, { onlyActive: true }),
    enabled: Boolean(hotelRecord?.id),
  });

  const { data: reservations = [], isLoading: loadingReservations } = useQuery({
    queryKey: ["today:reservations", hotelRecord?.id, reservationRangeStartIso, availabilityEndIso],
    queryFn: () =>
      fetchReservations({
        hotelId: hotelRecord!.id,
        startDate: reservationRangeStartIso,
        endDate: availabilityEndIso,
        statuses: ["pending_owner_confirmation", "owner_contacted", "confirmed"],
      }),
    enabled: Boolean(hotelRecord?.id),
  });

  const {
    data: activityEvents = [],
    isLoading: loadingActivity,
    error: activityError,
  } = useQuery({
    queryKey: ["today:activity", hotelRecord?.id, activitySinceIso],
    queryFn: () =>
      fetchHotelActivity({
        hotelId: hotelRecord!.id,
        sinceIso: activitySinceIso,
        limit: 30,
      }),
    enabled: Boolean(hotelRecord?.id),
  });

  const reservationsByWing = useMemo(() => {
    const map = new Map<string, ReservationRecord[]>();
    reservations.forEach((r) => {
      if (!r.wing_id) return;
      const list = map.get(r.wing_id) ?? [];
      list.push(r);
      map.set(r.wing_id, list);
    });
    return map;
  }, [reservations]);

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length) return [];
    return wings.map((wing) => ({
      ...wing,
      availability: buildWingCalendar({
        wing,
        reservations: reservationsByWing.get(wing.id) ?? [],
        blockedPeriods: wing.blocked_periods ?? [],
        startDate: reservationRangeStartIso,
        endDate: availabilityEndIso,
        alertThreshold: hotelRecord?.capacity_alert_threshold ?? 80,
        context: capacityContext,
      }),
    }));
  }, [
    wings,
    reservationsByWing,
    reservationRangeStartIso,
    availabilityEndIso,
    hotelRecord?.capacity_alert_threshold,
    capacityContext,
  ]);

  // Check if ALL wings are in simplified mode (no capacity control)
  // When true, hide occupancy-related metrics as they don't apply
  const isAllSimplifiedMode = useMemo(
    () => wings.length > 0 && wings.every((wing) => !wing.capacity_control),
    [wings],
  );

  const weeklyOccupancy = useMemo(
    () =>
      buildWeeklyOccupancyChartData({
        wings: wingsWithAvailability,
        startIso: weekStartIso,
        endIso: weekEndIso,
      }),
    [wingsWithAvailability, weekStartIso, weekEndIso],
  );

  const activityItems = useMemo(
    () =>
      buildActivityFeedItems({
        events: activityEvents,
        reservations,
        windowDays: 2,
        limit: 8,
      }),
    [activityEvents, reservations],
  );

  const overview = useMemo(() => {
    const checkins = reservations.filter(
      (reservation) =>
        reservation.status === "confirmed" &&
        (reservation.stay_status ?? "not_arrived") === "not_arrived" &&
        reservation.check_in_date === todayIso,
    ).length;
    const checkouts = reservations.filter(
      (reservation) =>
        (reservation.stay_status ?? "not_arrived") === "checked_in" && reservation.check_out_date === todayIso,
    ).length;
    const pending = reservations.filter((reservation) => reservation.status === "pending_owner_confirmation").length;
    const inHousePets = reservations
      .filter((reservation) => (reservation.stay_status ?? "not_arrived") === "checked_in")
      .reduce((sum, reservation) => sum + reservation.pet_count, 0);
    const totalRevenue = reservations.reduce(
      (sum, reservation) => sum + (reservation.final_total_amount ?? reservation.total_amount ?? 0),
      0,
    );
    // Only count capacity from managed wings (capacity_control=true)
    const managedWings = wings.filter((wing) => wing.capacity_control !== false);
    const totalCapacity = managedWings.reduce((sum, wing) => sum + (wing.max_pets ?? 0), 0);
    const occupancyRate = totalCapacity > 0 ? Math.min(100, Math.round((inHousePets / totalCapacity) * 100)) : 0;

    return {
      checkins,
      checkouts,
      pending,
      inHouse: inHousePets,
      revenue: totalRevenue,
      occupancy: occupancyRate,
      revenueVariation: 0,
    };
  }, [reservations, todayIso, wings]);

  const handleNewBooking = () => {
    if (!hotelRecord) {
      hookToast({
        title: "Complete seu cadastro",
        description: "Cadastre as informações do hotel antes de criar reservas internas.",
        variant: "destructive",
      });
      return;
    }
    setIsNewBookingOpen(true);
  };

  const handleQuickCheckin = () => {
    Analytics.track("quick_checkin_opened");
    setIsQuickCheckinOpen(true);
  };

  const handleBookingCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["today:reservations", hotelRecord?.id, reservationRangeStartIso, availabilityEndIso] });
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
    queryClient.invalidateQueries({ queryKey: ["today:activity", hotelRecord?.id, activitySinceIso] });
  };

  const stayMutation = useMutation({
    mutationFn: async (payload: {
      reservations: ReservationRecord[];
      timestampIso: string;
      note?: string | null;
      signature?: SignaturePayload | null;
    }) => {
      const actorId = user?.id ?? null;

      // Process sequentially to prevent partial state on batch errors
      const updates: ReservationRecord[] = [];
      const errors: { reservationId: string; error: string }[] = [];

      for (const reservation of payload.reservations) {
        try {
          const updated = await updateReservationStay({
            id: reservation.id,
            stayStatus: "checked_in",
            actualCheckInAt: payload.timestampIso,
            checkedInBy: actorId,
            checkInNote: payload.note ?? null,
          });

          if (updated) {
            updates.push(updated);
          }
        } catch (err) {
          errors.push({
            reservationId: reservation.id,
            error: err instanceof Error ? err.message : "Erro desconhecido",
          });
          // Stop on first error to prevent inconsistent state
          break;
        }
      }

      // If we had errors and some succeeded, provide detailed feedback
      if (errors.length > 0) {
        const succeeded = updates.length;
        const failed = errors.length;
        throw new Error(
          `${succeeded} reserva(s) atualizada(s). ${failed} falhou: ${errors[0].error}`
        );
      }

      return updates;
    },
    onSuccess: (updatedReservations) => {
      hookToast({ title: "Check-in registrado", description: "Chegada confirmada com sucesso." });
      Analytics.track("quick_checkin_completed", { reservationCount: updatedReservations.length });
      queryClient.invalidateQueries({ queryKey: ["today:reservations", hotelRecord?.id, reservationRangeStartIso, availabilityEndIso] });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity", hotelRecord?.id, activitySinceIso] });
      updatedReservations.forEach((updated) => {
        if (updated?.id) {
          queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
        }
      });
    },
    onError: (error) => {
      hookToast({
        title: "Nao foi possivel registrar",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
      Analytics.track("quick_checkin_failed");
      // Invalidate queries so UI reflects any partially persisted updates
      queryClient.invalidateQueries({ queryKey: ["today:reservations", hotelRecord?.id, reservationRangeStartIso, availabilityEndIso] });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity", hotelRecord?.id, activitySinceIso] });
    },
    onSettled: () => {
      setPendingStayAction(null);
    },
  });

  const handleQuickCheckinSelection = (reservation: ReservationRecord, groupReservations?: ReservationRecord[]) => {
    setPendingStayAction({
      reservation,
      action: "check_in",
      groupReservations,
    });
    setIsQuickCheckinOpen(false);
  };

  const handleConfirmStayChange = (payload: {
    action: PendingStayAction["action"];
    timestampIso: string;
    note?: string | null;
    applyToGroup?: boolean;
    signature?: SignaturePayload | null;
  }) => {
    if (!pendingStayAction) return;
    if (payload.action !== "check_in") return;
    const groupReservations = pendingStayAction.groupReservations ?? [];
    const targets =
      payload.applyToGroup && groupReservations.length > 1
        ? groupReservations
        : [pendingStayAction.reservation];

    stayMutation.mutate({
      reservations: targets,
      timestampIso: payload.timestampIso,
      note: payload.note,
      signature: payload.signature,
    });
  };

  const handleOnboardingCta = () => {
    const stepByTask: Record<string, 1 | 2 | 3> = {
      identity: 1,
      species: 2,
      publicPage: 3,
    };
    const targetTask = readyToPublish
      ? onboardingTasks.find((task) => task.key === "publicPage")
      : onboardingTasks.find((task) => !task.done) ?? onboardingTasks[0];
    const nextStep = targetTask ? stepByTask[targetTask.key] ?? 1 : 1;
    setCurrentOnboardingStep(nextStep);
    openOnboardingModal();
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">

      {!onboardingStatusLoading && onboardingStatusError && (
        <section className="rounded-3xl border border-destructive/30 bg-destructive/5 px-6 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-destructive">Não foi possível carregar o status do seu hotel.</p>
              <p className="text-sm text-ink-600">{onboardingStatusError}</p>
            </div>
            <Button variant="outline" onClick={() => refetchOnboardingStatus()}>
              Tentar novamente
            </Button>
          </div>
        </section>
      )}

      {shouldShowOnboardingBanner && (
        <section className="rounded-3xl border border-brand-200 bg-white/90 px-6 py-5 shadow-e2">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">Onboarding</p>
              <h2 className="mt-1 text-2xl font-display font-semibold text-ink-900">{bannerTitle}</h2>
              <p className="mt-2 text-sm text-ink-600">{bannerDescription}</p>
            </div>
            <div className="flex flex-col gap-1 lg:items-end">
              <Button onClick={handleOnboardingCta}>
                {readyToPublish ? "Publicar agora" : hasDraft ? "Retomar onboarding" : "Começar agora"}
              </Button>
              <p className="text-xs text-ink-500">
                {readyToPublish
                  ? "A revisão e a publicação acontecem aqui mesmo."
                  : "Vamos guiá-lo passo a passo dentro do produto."}
              </p>
            </div>
          </div>
          {readyToPublish ? (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-success/40 bg-success/5 p-5">
              <CheckCircle2 className="h-6 w-6 text-success" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-ink-900">Seu cadastro está completo.</p>
                <p className="mt-1 text-sm text-ink-600">
                  Clique em &quot;Publicar agora&quot; para colocar sua página no ar.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {onboardingTasks.map((task) => (
                <div
                  key={task.key}
                  className={cn(
                    "rounded-2xl border p-4",
                    task.done ? "border-success/40 bg-success/5" : "border-ink-100 bg-ink-50/60",
                  )}
                >
                  <div className="flex items-start gap-3">
                    {task.done ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 text-ink-300" aria-hidden="true" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{task.title}</p>
                      <p className="mt-1 text-xs text-ink-500">{task.description}</p>
                      <p
                        className={cn(
                          "mt-2 text-xs font-medium",
                          task.done ? "text-success" : "text-amber-600",
                        )}
                      >
                        {task.done ? "Concluído" : "Pendente"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Header */}
      <DashboardHeader userName={hotelRecord?.name ?? "Parceiro"} checkinsToday={overview.checkins} />

      {/* Top Section: Hero + KPI Grid */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Hero Card takes 2 columns on desktop */}
        <StatsHero
          totalRevenue={overview.revenue}
          occupancyRate={overview.occupancy}
          variation={overview.revenueVariation}
          onNewBooking={handleNewBooking}
          onQuickCheckin={handleQuickCheckin}
          hideOccupancy={isAllSimplifiedMode}
        />

        {/* KPI Grid takes 1 column on desktop */}
        <div className="h-full">
          <KpiGrid
            checkins={overview.checkins}
            checkouts={overview.checkouts}
            pending={overview.pending}
            inHouse={overview.inHouse}
          />
        </div>
      </section>

      {/* Middle Section: Timeline */}
      <section className="-mx-4 px-4 lg:mx-0 lg:px-0">
        <TimelineCarousel items={MOCK_TIMELINE} />
      </section>

      {/* Bottom Section: Charts & Feed */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="lg:col-span-2">
          {isAllSimplifiedMode ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-ink-100 bg-surface p-6 shadow-sm text-center">
              <p className="text-sm font-medium text-ink-600">Modo Simplificado</p>
              <p className="mt-2 text-xs text-ink-400">Controle de capacidade desativado. Use as configurações de alas para ativar limites de ocupação.</p>
            </div>
          ) : (
            <OccupancyChart
              data={weeklyOccupancy}
              loading={loadingWings || loadingReservations}
              emptyMessage={
                wingsWithAvailability.length
                  ? "Sem ocupação registrada no período analisado."
                  : "Cadastre e ative alas para começar a acompanhar a ocupação."
              }
            />
          )}
        </div>
        <div className="lg:col-span-1">
          {loadingActivity ? (
            <div className="flex h-full flex-col rounded-2xl border border-ink-100 bg-surface p-6 shadow-sm">
              <Skeleton className="h-5 w-1/3 rounded-full" />
              <div className="mt-6 space-y-4">
                {[0, 1, 2].map((key) => (
                  <div key={key} className="space-y-2">
                    <Skeleton className="h-4 w-2/3 rounded-full" />
                    <Skeleton className="h-3 w-full rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <ActivityFeed
              activities={activityItems}
              emptyMessage={
                activityError
                  ? "Não foi possível carregar as atividades."
                  : "Sem atividades recentes nas últimas horas."
              }
            />
          )}
        </div>
      </section>

      {(isNewBookingOpen || hasNewBookingOpened) && (
        <NewReservationDrawer
          open={isNewBookingOpen}
          onOpenChange={setIsNewBookingOpen}
          hotel={hotelRecord}
          wings={wingsWithAvailability}
          availabilityStart={availabilityStartIso}
          availabilityEnd={availabilityEndIso}
          onCreated={handleBookingCreated}
          isLoading={loadingReservations || loadingWings}
        />
      )}

      {(isQuickCheckinOpen || hasQuickCheckinOpened) && (
        <QuickCheckinDialog
          open={isQuickCheckinOpen}
          onOpenChange={setIsQuickCheckinOpen}
          reservations={reservations}
          wings={wings}
          isLoading={loadingReservations}
          onSelectReservation={handleQuickCheckinSelection}
        />
      )}

      <StayActionDialog
        pendingAction={pendingStayAction}
        onClose={() => setPendingStayAction(null)}
        onConfirm={handleConfirmStayChange}
        isSubmitting={stayMutation.isPending}
      />
    </main>
  );
};

export default TodayDashboard;
