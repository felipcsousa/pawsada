import { useQueryClient } from "@tanstack/react-query";
import {
  invalidateReservationQueries,
  todayBaseTargets,
} from "@/domains/reservations";
import type { PendingStayAction } from "../reservations/types";
import { useTodayQuickCheckinMutation } from "./useTodayQuickCheckinMutation";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayScreenMutationsParams = {
  user: TodayPageUser;
  hotelRecord: { id?: string } | null | undefined;
  reservationRangeStartIso: string;
  availabilityEndIso: string;
  activitySinceIso: string;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
};

export function useTodayScreenMutations({
  user,
  hotelRecord,
  reservationRangeStartIso,
  availabilityEndIso,
  activitySinceIso,
  setPendingStayAction,
}: UseTodayScreenMutationsParams) {
  const queryClient = useQueryClient();

  const handleBookingCreated = () => {
    invalidateReservationQueries(queryClient, todayBaseTargets({
      hotelId: hotelRecord?.id,
      reservationRangeStart: reservationRangeStartIso,
      reservationRangeEnd: availabilityEndIso,
      activitySince: activitySinceIso,
    }));
  };

  const { stayMutation } = useTodayQuickCheckinMutation({
    user,
    hotelRecord,
    reservationRangeStartIso,
    availabilityEndIso,
    activitySinceIso,
    setPendingStayAction,
  });

  return {
    handleBookingCreated,
    stayMutation,
  };
}
