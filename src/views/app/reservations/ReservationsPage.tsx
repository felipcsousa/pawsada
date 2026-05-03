"use client";

import { useMemo, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useReservationWindow } from "@/hooks/useReservationWindow";
import {
  type ReservationRecord,
} from "@/domains/reservations";
import {
  ReservationFilterKey,
  PendingAction,
  PendingStayAction,
  ReservationAction,
  SignaturePayload,
} from "./types";
import { ReservationKpiSection } from "./ReservationKpiSection";
import { ReservationFilterSection } from "./ReservationFilterSection";
import { ReservationListSection } from "./ReservationListSection";
import { ReservationWindowSelector } from "./ReservationWindowSelector";
import { useReservationsPageData } from "./hooks";
import { useReservationsScreenState } from "./screenState";
import { useReservationsViewModel } from "./viewModel";

const NewReservationDrawer = dynamic(() =>
  import("@/views/app/today/NewReservationDrawer").then((mod) => mod.NewReservationDrawer)
);

const ReservationDetailsDrawer = dynamic(() =>
  import("./ReservationDetailsDrawer").then((mod) => mod.ReservationDetailsDrawer)
);
const StatusChangeDialog = dynamic(() =>
  import("./StatusChangeDialog").then((mod) => mod.StatusChangeDialog)
);
const StayActionDialog = dynamic(() =>
  import("./StayActionDialog").then((mod) => mod.StayActionDialog)
);
const ReservationWingDialog = dynamic(() =>
  import("./ReservationWingDialog").then((mod) => mod.ReservationWingDialog)
);
const ReservationDatesDialog = dynamic(() =>
  import("./ReservationDatesDialog").then((mod) => mod.ReservationDatesDialog)
);
const ReservationPetsDialog = dynamic(() =>
  import("./ReservationPetsDialog").then((mod) => mod.ReservationPetsDialog)
);

export default function ReservationsPage() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<ReservationFilterKey>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const screenState = useReservationsScreenState();

  const today = useMemo(() => new Date(), []);
  const { startIso, endIso, setWindow } = useReservationWindow({ userId: user?.id });

  const {
    hotel,
    wings,
    reservations,
    loadingHotel,
    loadingReservations,
    loadingAvailability,
    availabilityStartIso,
    availabilityEndIso,
    wingMap,
    wingsWithAvailability,
    statusMutation,
    stayMutation,
    wingMutation,
    datesMutation,
    petsMutation,
    handleReservationCreated,
  } = useReservationsPageData({
    user,
    startIso,
    endIso,
    isNewReservationOpen: screenState.isNewReservationOpen,
    hasNewReservationOpened: screenState.hasNewReservationOpened,
    setSelectedReservation: screenState.setSelectedReservation,
    setPendingAction: screenState.setPendingAction,
    setPendingStayAction: screenState.setPendingStayAction,
    setPendingWingUpdate: screenState.setPendingWingUpdate,
    setPendingDatesUpdate: screenState.setPendingDatesUpdate,
    setPendingPetsUpdate: screenState.setPendingPetsUpdate,
  });

  const viewModel = useReservationsViewModel({
    reservations,
    statusFilter,
    searchTerm,
    today,
  });

  const handleActionSelection = useCallback((reservation: ReservationRecord, action: ReservationAction) => {
    screenState.setPendingAction({ reservation, action });
  }, [screenState]);

  const handleStayActionSelection = useCallback((reservation: ReservationRecord, action: PendingStayAction["action"]) => {
    const groupReservations = action === "check_in" && reservation.allocation_group_id
      ? reservations.filter(
        (item) =>
          item.allocation_group_id === reservation.allocation_group_id &&
          item.status === "confirmed" &&
          (item.stay_status ?? "not_arrived") === "not_arrived",
      )
      : [];
    screenState.setPendingStayAction({
      reservation,
      action,
      groupReservations: groupReservations.length > 1 ? groupReservations : undefined,
    });
  }, [reservations, screenState]);

  const handleOpenReservationDetails = useCallback((reservation: ReservationRecord) => {
    screenState.setSelectedReservation(reservation);
  }, [screenState]);

  const handleConfirmStatusChange = (note?: string | null) => {
    if (!screenState.pendingAction) return;
    statusMutation.mutate({
      id: screenState.pendingAction.reservation.id,
      target: screenState.pendingAction.action.target,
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
    signature?: SignaturePayload | null;
  }) => {
    if (!screenState.pendingStayAction) return;
    const groupReservations = screenState.pendingStayAction.groupReservations ?? [];
    const targets =
      payload.applyToGroup && groupReservations.length > 1
        ? groupReservations
        : [screenState.pendingStayAction.reservation];

    stayMutation.mutate({
      reservations: targets,
      action: payload.action,
      timestampIso: payload.timestampIso,
      checkOutDate: payload.checkOutDate,
      finalTotalAmount: payload.finalTotalAmount,
      note: payload.note,
      signature: payload.signature,
    });
  };

  const isLoading = loadingHotel || loadingReservations;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-24 pt-6 md:pb-10 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-ink-500 text-xs font-medium uppercase tracking-wider">
          <ClipboardList className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          Gestão de Reservas
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-ink-900 tracking-tight">Reservas</h1>
            <p className="text-sm text-ink-500 mt-0.5">Gestão centralizada de reservas e ocupação.</p>
          </div>
          <div className="flex items-center gap-3">
            <ReservationWindowSelector startIso={startIso} endIso={endIso} onSelectWindow={setWindow} />
            <Button className="hidden md:inline-flex" onClick={() => screenState.setIsNewReservationOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nova reserva
            </Button>
          </div>
        </div>
      </header>

      <ReservationKpiSection stats={viewModel.stats} />

      <ReservationFilterSection
        currentFilter={statusFilter}
        onFilterChange={setStatusFilter}
        counts={viewModel.filterCounts}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <ReservationListSection
        items={viewModel.reservationItems}
        isLoading={isLoading}
        onOpenDetails={handleOpenReservationDetails}
        filterLabel={viewModel.filterDefinition.label}
      />

      {/* FAB Mobile */}
      <Button
        className="fixed bottom-24 right-6 h-14 w-14 rounded-full shadow-e3 md:hidden z-30"
        size="icon"
        onClick={() => screenState.setIsNewReservationOpen(true)}
        aria-label="Nova reserva"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {(screenState.selectedReservation || screenState.hasDetailsOpened) && (
        <ReservationDetailsDrawer
          reservation={screenState.selectedReservation}
          wing={screenState.selectedReservation?.wing_id ? wingMap.get(screenState.selectedReservation.wing_id) : undefined}
          hotel={hotel ?? null}
          onClose={() => screenState.setSelectedReservation(null)}
          onActionSelect={handleActionSelection}
          onStayActionSelect={handleStayActionSelection}
          onEditWing={(reservation) => screenState.setPendingWingUpdate(reservation)}
          onEditDates={(reservation) => screenState.setPendingDatesUpdate(reservation)}
          onEditPets={(reservation) => screenState.setPendingPetsUpdate(reservation)}
          isUpdating={statusMutation.isPending}
          isStayUpdating={stayMutation.isPending}
          isEditingDetails={wingMutation.isPending || datesMutation.isPending || petsMutation.isPending}
        />
      )}

      {(screenState.pendingAction || screenState.hasStatusDialogOpened) && (
        <StatusChangeDialog
          pendingAction={screenState.pendingAction}
          onClose={() => screenState.setPendingAction(null)}
          onConfirm={handleConfirmStatusChange}
          isSubmitting={statusMutation.isPending}
        />
      )}

      {(screenState.pendingStayAction || screenState.hasStayActionOpened) && (
        <StayActionDialog
          pendingAction={screenState.pendingStayAction}
          onClose={() => screenState.setPendingStayAction(null)}
          onConfirm={handleConfirmStayChange}
          isSubmitting={stayMutation.isPending}
        />
      )}

      {(screenState.pendingWingUpdate || screenState.hasWingUpdateOpened) && (
        <ReservationWingDialog
          reservation={screenState.pendingWingUpdate}
          wings={wings}
          isSubmitting={wingMutation.isPending}
          onClose={() => screenState.setPendingWingUpdate(null)}
          onConfirm={(payload) => wingMutation.mutate(payload)}
        />
      )}

      {(screenState.pendingDatesUpdate || screenState.hasDatesUpdateOpened) && (
        <ReservationDatesDialog
          reservation={screenState.pendingDatesUpdate}
          wing={screenState.pendingDatesUpdate?.wing_id ? wingMap.get(screenState.pendingDatesUpdate.wing_id) : undefined}
          isSubmitting={datesMutation.isPending}
          onClose={() => screenState.setPendingDatesUpdate(null)}
          onConfirm={(payload) => datesMutation.mutate(payload)}
        />
      )}

      {(screenState.pendingPetsUpdate || screenState.hasPetsUpdateOpened) && (
        <ReservationPetsDialog
          reservation={screenState.pendingPetsUpdate}
          isSubmitting={petsMutation.isPending}
          onClose={() => screenState.setPendingPetsUpdate(null)}
          onConfirm={(payload) => petsMutation.mutate(payload)}
        />
      )}

      {(screenState.isNewReservationOpen || screenState.hasNewReservationOpened) && (
        <NewReservationDrawer
          open={screenState.isNewReservationOpen}
          onOpenChange={screenState.setIsNewReservationOpen}
          hotel={hotel ?? null}
          wings={wingsWithAvailability}
          availabilityStart={availabilityStartIso}
          availabilityEnd={availabilityEndIso}
          onCreated={() => {
            handleReservationCreated();
            screenState.setIsNewReservationOpen(false);
          }}
          isLoading={loadingAvailability}
        />
      )}
    </main>
  );
}
