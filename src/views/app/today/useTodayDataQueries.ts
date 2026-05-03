import { useQuery } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import { fetchWingsByHotel, wingKeys } from "@/domains/wings";
import {
  fetchHotelActivity,
  fetchReservations,
  reservationKeys,
} from "@/domains/reservations";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayDataQueriesParams = {
  user: TodayPageUser;
  weekStartIso: string;
  activitySinceIso: string;
  reservationRangeStartIso: string;
  availabilityEndIso: string;
};

export function useTodayDataQueries({
  user,
  weekStartIso,
  activitySinceIso,
  reservationRangeStartIso,
  availabilityEndIso,
}: UseTodayDataQueriesParams) {
  const { data: hotelRecord } = useQuery({
    queryKey: hotelKeys.byOwner(user?.id),
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: wingKeys.activeByHotel(hotelRecord?.id),
    queryFn: () => fetchWingsByHotel(hotelRecord!.id, undefined, { onlyActive: true }),
    enabled: Boolean(hotelRecord?.id),
  });

  const { data: reservations = [], isLoading: loadingReservations } = useQuery({
    queryKey: reservationKeys.todayReservations(hotelRecord?.id, reservationRangeStartIso, availabilityEndIso),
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
    queryKey: reservationKeys.todayActivity(hotelRecord?.id, activitySinceIso),
    queryFn: () =>
      fetchHotelActivity({
        hotelId: hotelRecord!.id,
        sinceIso: activitySinceIso,
        limit: 30,
      }),
    enabled: Boolean(hotelRecord?.id),
  });

  return {
    hotelRecord,
    wings,
    reservations,
    loadingWings,
    loadingReservations,
    activityEvents,
    loadingActivity,
    activityError,
  };
}
