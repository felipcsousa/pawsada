"use client";
import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { format } from "date-fns";
import { DashboardHeader } from "../dashboard/DashboardHeader";
import { StatsHero } from "../dashboard/StatsHero";
import { KpiGrid } from "../dashboard/KpiGrid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { type ReservationRecord } from "@/domains/reservations";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { getActivitySinceIso, getWeekRangeForToday } from "./utils";
import { PendingStayAction, SignaturePayload } from "../reservations/types";
import { StayActionDialog } from "../reservations/StayActionDialog";
import { Analytics } from "@/domains/platform/analytics";
import { useOnboardingStore } from "@/domains/onboarding";
import { useTodayPageData } from "./hooks";
import { useTodayScreenState } from "./screenState";
import { useTodayViewModel } from "./viewModel";

// Optimize: Lazy load heavy interactive components to reduce initial bundle size
const NewReservationDrawer = dynamic(() =>
  import("./NewReservationDrawer").then((mod) => mod.NewReservationDrawer)
);
const QuickCheckinDialog = dynamic(() =>
  import("./QuickCheckinDialog").then((mod) => mod.QuickCheckinDialog)
);

// Defer below-fold chart to isolate recharts from initial bundle (~100 kB)
const OccupancyChart = dynamic(() =>
  import("../dashboard/OccupancyChart").then((mod) => mod.OccupancyChart),
  {
    loading: () => (
      <div className="flex min-h-[320px] w-full flex-col justify-between rounded-2xl border border-ink-100 bg-surface p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Skeleton className="h-5 w-36 rounded-full" />
            <Skeleton className="mt-2 h-4 w-48 rounded-full" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-4 w-16 rounded-full" />
            <Skeleton className="h-4 w-12 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    ),
  }
);

// Defer activity feed (below fold, non-critical)
const ActivityFeed = dynamic(() =>
  import("../dashboard/ActivityFeed").then((mod) => mod.ActivityFeed),
  {
    loading: () => (
      <div className="flex h-full flex-col rounded-2xl border border-ink-100 bg-surface p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-ink-100 pb-4">
          <Skeleton className="h-5 w-36 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
        </div>
        <div className="mt-4 space-y-4">
          {[0, 1, 2].map((key) => (
            <div key={key} className="space-y-2">
              <Skeleton className="h-4 w-2/3 rounded-full" />
              <Skeleton className="h-3 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    ),
  }
);

// Defer timeline carousel (below fold)
const TimelineCarousel = dynamic(() =>
  import("../dashboard/TimelineCarousel").then((mod) => mod.TimelineCarousel),
  {
    loading: () => (
      <div className="w-full">
        <div className="mb-4 flex items-center justify-between px-1">
          <Skeleton className="h-4 w-28 rounded-full" />
          <Skeleton className="h-3 w-16 rounded-full" />
        </div>
        <div className="flex h-32 w-full items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-ink-50/50">
          <Skeleton className="h-4 w-32 rounded-full" />
        </div>
      </div>
    ),
  }
);

const TodayPage = () => {
  const { user } = useAuth();
  const { toast: hookToast } = useToast();
  const screenState = useTodayScreenState();
  const setCurrentOnboardingStep = useOnboardingStore((state) => state.setCurrentStep);

  const { startIso: weekStartIso, endIso: weekEndIso } = useMemo(() => getWeekRangeForToday(), []);
  const activitySinceIso = useMemo(() => getActivitySinceIso(), []);
  const todayIso = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  const {
    hotelRecord,
    wings,
    reservations,
    loadingWings,
    loadingReservations,
    activityEvents,
    loadingActivity,
    activityError,
    availabilityStartIso,
    availabilityEndIso,
    wingsWithAvailability,
    handleBookingCreated,
    stayMutation,
  } = useTodayPageData({
    user,
    weekStartIso,
    activitySinceIso,
    setPendingStayAction: screenState.setPendingStayAction,
  });

  const viewModel = useTodayViewModel({
    reservations,
    wings,
    wingsWithAvailability,
    activityEvents,
    weekStartIso,
    weekEndIso,
    todayIso,
  });

    const {
      hotel: onboardingHotel,
      hasPublishedHotel,
      tasks,
      loading: onboardingStatusLoading,
      readyToPublish,
      error: onboardingStatusError,
    refetch: refetchOnboardingStatus,
  } = useOnboardingStatus();
  const activeHotelRecord = hotelRecord ?? onboardingHotel;
  const shouldShowSetupReminder =
    !onboardingStatusLoading && !hasPublishedHotel && !onboardingStatusError;

  const handleSetupReminderClick = () => {
    if (readyToPublish) {
      setCurrentOnboardingStep(3);
      return;
    }

    const firstPendingTask = tasks.find((task) => !task.done)?.key;
    const nextStepByTaskKey: Record<string, 1 | 2 | 3> = {
      identity: 1,
      species: 2,
      publicPage: 3,
    };

    setCurrentOnboardingStep(nextStepByTaskKey[firstPendingTask ?? "identity"] ?? 1);
  };

  const handleNewBooking = () => {
    if (!activeHotelRecord) {
      hookToast({
        title: "Complete seu cadastro",
        description: "Cadastre as informações do hotel antes de criar reservas internas.",
        variant: "destructive",
      });
      return;
    }
    screenState.setIsNewBookingOpen(true);
  };

  const handleQuickCheckin = () => {
    Analytics.track("quick_checkin_opened");
    screenState.setIsQuickCheckinOpen(true);
  };

  const handleQuickCheckinSelection = (reservation: ReservationRecord, groupReservations?: ReservationRecord[]) => {
    screenState.setPendingStayAction({
      reservation,
      action: "check_in",
      groupReservations,
    });
    screenState.setIsQuickCheckinOpen(false);
  };

  const handleConfirmStayChange = (payload: {
    action: PendingStayAction["action"];
    timestampIso: string;
    note?: string | null;
    applyToGroup?: boolean;
    signature?: SignaturePayload | null;
  }) => {
    if (!screenState.pendingStayAction) return;
    if (payload.action !== "check_in") return;
    const groupReservations = screenState.pendingStayAction.groupReservations ?? [];
    const targets =
      payload.applyToGroup && groupReservations.length > 1
        ? groupReservations
        : [screenState.pendingStayAction.reservation];

    stayMutation.mutate({
      reservations: targets,
      timestampIso: payload.timestampIso,
      note: payload.note,
      signature: payload.signature,
    });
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

      {shouldShowSetupReminder && (
        <section className="rounded-3xl border border-brand-200 bg-white/90 px-6 py-5 shadow-e2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink-900">
                {readyToPublish
                  ? "Tudo pronto para publicar"
                  : "Complete a configuração do seu hotel"}
              </p>
              <p className="mt-1 text-sm text-ink-600">
                {readyToPublish
                  ? "Revise os dados e publique sua página para liberar reservas."
                  : "Preencha as informações essenciais para liberar reservas e a página pública."}
              </p>
            </div>
            <Button asChild>
              <Link href="/onboarding" onClick={handleSetupReminderClick}>
                {readyToPublish ? "Publicar agora" : "Continuar configuração"}
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* Header */}
      <DashboardHeader userName={activeHotelRecord?.name ?? "Parceiro"} checkinsToday={viewModel.overview.checkins} />

      {/* Top Section: Hero + KPI Grid */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Hero Card takes 2 columns on desktop */}
        <StatsHero
          totalRevenue={viewModel.overview.revenue}
          occupancyRate={viewModel.overview.occupancy}
          variation={viewModel.overview.revenueVariation}
          onNewBooking={handleNewBooking}
          onQuickCheckin={handleQuickCheckin}
          hideOccupancy={viewModel.isAllSimplifiedMode}
        />

        {/* KPI Grid takes 1 column on desktop */}
        <div className="h-full">
          <KpiGrid
            checkins={viewModel.overview.checkins}
            checkouts={viewModel.overview.checkouts}
            pending={viewModel.overview.pending}
            inHouse={viewModel.overview.inHouse}
          />
        </div>
      </section>

      {/* Middle Section: Timeline */}
      <section className="-mx-4 px-4 lg:mx-0 lg:px-0">
        <TimelineCarousel items={[]} />
      </section>

      {/* Bottom Section: Charts & Feed */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="lg:col-span-2">
          {viewModel.isAllSimplifiedMode ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-ink-100 bg-surface p-6 shadow-sm text-center">
              <p className="text-sm font-medium text-ink-600">Modo Simplificado</p>
              <p className="mt-2 text-xs text-ink-400">Controle de capacidade desativado. Use as configurações de alas para ativar limites de ocupação.</p>
            </div>
          ) : (
            <OccupancyChart
              data={viewModel.weeklyOccupancy}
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
              activities={viewModel.activityItems}
              emptyMessage={
                activityError
                  ? "Não foi possível carregar as atividades."
                  : "Sem atividades recentes nas últimas horas."
              }
            />
          )}
        </div>
      </section>

      {(screenState.isNewBookingOpen || screenState.hasNewBookingOpened) && (
        <NewReservationDrawer
          open={screenState.isNewBookingOpen}
          onOpenChange={screenState.setIsNewBookingOpen}
          hotel={activeHotelRecord}
          wings={wingsWithAvailability}
          availabilityStart={availabilityStartIso}
          availabilityEnd={availabilityEndIso}
          onCreated={handleBookingCreated}
          isLoading={loadingReservations || loadingWings}
        />
      )}

      {(screenState.isQuickCheckinOpen || screenState.hasQuickCheckinOpened) && (
        <QuickCheckinDialog
          open={screenState.isQuickCheckinOpen}
          onOpenChange={screenState.setIsQuickCheckinOpen}
          reservations={reservations}
          wings={wings}
          isLoading={loadingReservations}
          onSelectReservation={handleQuickCheckinSelection}
        />
      )}

      <StayActionDialog
        pendingAction={screenState.pendingStayAction}
        onClose={() => screenState.setPendingStayAction(null)}
        onConfirm={handleConfirmStayChange}
        isSubmitting={stayMutation.isPending}
      />
    </main>
  );
};

export default TodayPage;
