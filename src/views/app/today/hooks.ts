import type { Dispatch, SetStateAction } from "react";
import type { ReservationRecord } from "@/domains/reservations";
import type { PendingStayAction } from "../reservations/types";
import { useTodayScreenQueries } from "./screenQueries";
import { useTodayScreenMutations } from "./screenMutations";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayPageDataParams = {
  user: TodayPageUser;
  weekStartIso: string;
  activitySinceIso: string;
  setPendingStayAction: Dispatch<SetStateAction<PendingStayAction | null>>;
};

export function useTodayPageData({
  user,
  weekStartIso,
  activitySinceIso,
  setPendingStayAction,
}: UseTodayPageDataParams) {
  const queries = useTodayScreenQueries({
    user,
    weekStartIso,
    activitySinceIso,
  });

  const mutations = useTodayScreenMutations({
    user,
    hotelRecord: queries.hotelRecord,
    reservationRangeStartIso: queries.reservationRangeStartIso,
    availabilityEndIso: queries.availabilityEndIso,
    activitySinceIso,
    setPendingStayAction,
  });

  return {
    hotelRecord: queries.hotelRecord,
    wings: queries.wings,
    reservations: queries.reservations,
    loadingWings: queries.loadingWings,
    loadingReservations: queries.loadingReservations,
    activityEvents: queries.activityEvents,
    loadingActivity: queries.loadingActivity,
    activityError: queries.activityError,
    availabilityStartIso: queries.availabilityStartIso,
    availabilityEndIso: queries.availabilityEndIso,
    reservationRangeStartIso: queries.reservationRangeStartIso,
    wingsWithAvailability: queries.wingsWithAvailability,
    handleBookingCreated: mutations.handleBookingCreated,
    stayMutation: mutations.stayMutation,
  };
}
