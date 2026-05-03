import { useState, useEffect } from "react";
import type { ReservationRecord } from "@/domains/reservations";
import type { PendingAction, PendingStayAction } from "./types";

export function useReservationsScreenState() {
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);
  const [pendingWingUpdate, setPendingWingUpdate] = useState<ReservationRecord | null>(null);
  const [pendingDatesUpdate, setPendingDatesUpdate] = useState<ReservationRecord | null>(null);
  const [pendingPetsUpdate, setPendingPetsUpdate] = useState<ReservationRecord | null>(null);
  const [isNewReservationOpen, setIsNewReservationOpen] = useState(false);
  const [hasNewReservationOpened, setHasNewReservationOpened] = useState(false);

  const [hasDetailsOpened, setHasDetailsOpened] = useState(false);
  const [hasStatusDialogOpened, setHasStatusDialogOpened] = useState(false);
  const [hasStayActionOpened, setHasStayActionOpened] = useState(false);
  const [hasWingUpdateOpened, setHasWingUpdateOpened] = useState(false);
  const [hasDatesUpdateOpened, setHasDatesUpdateOpened] = useState(false);
  const [hasPetsUpdateOpened, setHasPetsUpdateOpened] = useState(false);

  // Keep components mounted after first open to preserve exit animations and state
  useEffect(() => {
    if (isNewReservationOpen && !hasNewReservationOpened) setHasNewReservationOpened(true);
    if (selectedReservation && !hasDetailsOpened) setHasDetailsOpened(true);
    if (pendingAction && !hasStatusDialogOpened) setHasStatusDialogOpened(true);
    if (pendingStayAction && !hasStayActionOpened) setHasStayActionOpened(true);
    if (pendingWingUpdate && !hasWingUpdateOpened) setHasWingUpdateOpened(true);
    if (pendingDatesUpdate && !hasDatesUpdateOpened) setHasDatesUpdateOpened(true);
    if (pendingPetsUpdate && !hasPetsUpdateOpened) setHasPetsUpdateOpened(true);
  }, [
    isNewReservationOpen,
    hasNewReservationOpened,
    selectedReservation,
    hasDetailsOpened,
    pendingAction,
    hasStatusDialogOpened,
    pendingStayAction,
    hasStayActionOpened,
    pendingWingUpdate,
    hasWingUpdateOpened,
    pendingDatesUpdate,
    hasDatesUpdateOpened,
    pendingPetsUpdate,
    hasPetsUpdateOpened,
  ]);

  return {
    selectedReservation,
    setSelectedReservation,
    pendingAction,
    setPendingAction,
    pendingStayAction,
    setPendingStayAction,
    pendingWingUpdate,
    setPendingWingUpdate,
    pendingDatesUpdate,
    setPendingDatesUpdate,
    pendingPetsUpdate,
    setPendingPetsUpdate,
    isNewReservationOpen,
    setIsNewReservationOpen,
    hasNewReservationOpened,
    hasDetailsOpened,
    hasStatusDialogOpened,
    hasStayActionOpened,
    hasWingUpdateOpened,
    hasDatesUpdateOpened,
    hasPetsUpdateOpened,
  };
}
