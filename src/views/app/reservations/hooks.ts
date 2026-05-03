import type { ReservationRecord } from "@/domains/reservations";
import type { PendingAction, PendingStayAction } from "./types";
import { useReservationsScreenQueries } from "./screenQueries";
import { useReservationsScreenMutations } from "./screenMutations";

type ReservationsPageUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsPageDataParams = {
  user: ReservationsPageUser;
  startIso: string;
  endIso: string;
  isNewReservationOpen: boolean;
  hasNewReservationOpened: boolean;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingAction: React.Dispatch<React.SetStateAction<PendingAction | null>>;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
  setPendingWingUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingDatesUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingPetsUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
};

export function useReservationsPageData({
  user,
  startIso,
  endIso,
  isNewReservationOpen,
  hasNewReservationOpened,
  setSelectedReservation,
  setPendingAction,
  setPendingStayAction,
  setPendingWingUpdate,
  setPendingDatesUpdate,
  setPendingPetsUpdate,
}: UseReservationsPageDataParams) {
  const queries = useReservationsScreenQueries({
    user,
    startIso,
    endIso,
    isNewReservationOpen,
    hasNewReservationOpened,
  });

  const mutations = useReservationsScreenMutations({
    user,
    hotel: queries.hotel,
    startIso,
    endIso,
    availabilityStartIso: queries.availabilityStartIso,
    availabilityEndIso: queries.availabilityEndIso,
    setSelectedReservation,
    setPendingAction,
    setPendingStayAction,
    setPendingWingUpdate,
    setPendingDatesUpdate,
    setPendingPetsUpdate,
  });

  return {
    hotel: queries.hotel,
    wings: queries.wings,
    reservations: queries.reservations,
    loadingHotel: queries.loadingHotel,
    loadingReservations: queries.loadingReservations,
    loadingAvailability: queries.loadingAvailability,
    availabilityStartIso: queries.availabilityStartIso,
    availabilityEndIso: queries.availabilityEndIso,
    wingMap: queries.wingMap,
    wingsWithAvailability: queries.wingsWithAvailability,
    statusMutation: mutations.statusMutation,
    stayMutation: mutations.stayMutation,
    wingMutation: mutations.wingMutation,
    datesMutation: mutations.datesMutation,
    petsMutation: mutations.petsMutation,
    handleReservationCreated: mutations.handleReservationCreated,
  };
}
