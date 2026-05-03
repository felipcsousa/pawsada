import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import { fetchWingsByHotel, wingKeys } from "@/domains/wings";
import {
  buildAvailabilityPayloads,
  createCapacityContext,
  fetchHotelActivity,
  fetchReservations,
  getAvailabilityWindow,
  reservationKeys,
  type WingAvailabilityPayload,
} from "@/domains/reservations";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayScreenQueriesParams = {
  user: TodayPageUser;
  weekStartIso: string;
  activitySinceIso: string;
};

export function useTodayScreenQueries({
  user,
  weekStartIso,
  activitySinceIso,
}: UseTodayScreenQueriesParams) {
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

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length) return [];
    return buildAvailabilityPayloads({
      wings,
      reservations,
      startDate: reservationRangeStartIso,
      endDate: availabilityEndIso,
      alertThreshold: hotelRecord?.capacity_alert_threshold ?? 80,
      context: capacityContext,
    });
  }, [
    wings,
    reservations,
    reservationRangeStartIso,
    availabilityEndIso,
    hotelRecord?.capacity_alert_threshold,
    capacityContext,
  ]);

  return {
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
    reservationRangeStartIso,
    wingsWithAvailability,
  };
}
