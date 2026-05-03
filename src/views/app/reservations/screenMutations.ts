import type { ReservationRecord } from "@/domains/reservations";
import type { PendingAction, PendingStayAction } from "./types";
import { useReservationsStatusMutation } from "./useReservationsStatusMutation";
import { useReservationsStayMutation } from "./useReservationsStayMutation";
import { useReservationsEditSurfaceMutations } from "./useReservationsEditSurfaceMutations";

type ReservationsPageUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsScreenMutationsParams = {
  user: ReservationsPageUser;
  hotel: { id?: string; capacity_alert_threshold?: number } | null | undefined;
  startIso: string;
  endIso: string;
  availabilityStartIso: string;
  availabilityEndIso: string;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingAction: React.Dispatch<React.SetStateAction<PendingAction | null>>;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
  setPendingWingUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingDatesUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingPetsUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
};

export function useReservationsScreenMutations({
  user,
  hotel,
  startIso,
  endIso,
  availabilityStartIso,
  availabilityEndIso,
  setSelectedReservation,
  setPendingAction,
  setPendingStayAction,
  setPendingWingUpdate,
  setPendingDatesUpdate,
  setPendingPetsUpdate,
}: UseReservationsScreenMutationsParams) {
  const { statusMutation } = useReservationsStatusMutation({
    user,
    hotel,
    startIso,
    endIso,
    availabilityStartIso,
    availabilityEndIso,
    setSelectedReservation,
    setPendingAction,
  });

  const { stayMutation } = useReservationsStayMutation({
    user,
    hotel,
    startIso,
    endIso,
    availabilityStartIso,
    availabilityEndIso,
    setSelectedReservation,
    setPendingStayAction,
  });

  const { wingMutation, datesMutation, petsMutation, handleReservationCreated } = useReservationsEditSurfaceMutations({
    user,
    hotel,
    startIso,
    endIso,
    availabilityStartIso,
    availabilityEndIso,
    setSelectedReservation,
    setPendingWingUpdate,
    setPendingDatesUpdate,
    setPendingPetsUpdate,
  });

  return {
    statusMutation,
    stayMutation,
    wingMutation,
    datesMutation,
    petsMutation,
    handleReservationCreated,
  };
}
