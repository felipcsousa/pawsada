import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchWingsByHotel, type WingWithRelations, wingKeys } from "@/domains/wings";
import {
  buildAvailabilityPayloads,
  createCapacityContext,
  fetchReservations,
  getAvailabilityWindow,
  reservationKeys,
  type WingAvailabilityPayload,
} from "@/domains/reservations";
import { useReservationsDataQueries } from "./useReservationsDataQueries";

type ReservationsPageUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsScreenQueriesParams = {
  user: ReservationsPageUser;
  startIso: string;
  endIso: string;
  isNewReservationOpen: boolean;
  hasNewReservationOpened: boolean;
};

export function useReservationsScreenQueries({
  user,
  startIso,
  endIso,
  isNewReservationOpen,
  hasNewReservationOpened,
}: UseReservationsScreenQueriesParams) {
  const dataQueries = useReservationsDataQueries({ user, startIso, endIso });

  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;

  const capacityContext = useMemo(
    () => createCapacityContext(availabilityStartIso, availabilityEndIso),
    [availabilityStartIso, availabilityEndIso],
  );

  const shouldFetchAvailability = isNewReservationOpen || hasNewReservationOpened;

  const {
    data: availabilityReservations = [],
    isLoading: loadingAvailability,
  } = useQuery({
    queryKey: reservationKeys.availabilityByHotelAndWindow(dataQueries.hotel?.id, availabilityStartIso, availabilityEndIso),
    queryFn: () =>
      fetchReservations({
        hotelId: dataQueries.hotel!.id,
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
      }),
    enabled: Boolean(dataQueries.hotel?.id) && shouldFetchAvailability,
  });

  const wingMap = useMemo(() => {
    const map = new Map<string, WingWithRelations>();
    dataQueries.wings.forEach((wing) => map.set(wing.id, wing));
    return map;
  }, [dataQueries.wings]);

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!dataQueries.wings.length || !shouldFetchAvailability) return [];
    return buildAvailabilityPayloads({
      wings: dataQueries.wings,
      reservations: availabilityReservations,
      startDate: availabilityStartIso,
      endDate: availabilityEndIso,
      alertThreshold: dataQueries.hotel?.capacity_alert_threshold ?? 80,
      context: capacityContext,
    });
  }, [
    dataQueries.wings,
    availabilityReservations,
    availabilityStartIso,
    availabilityEndIso,
    dataQueries.hotel?.capacity_alert_threshold,
    capacityContext,
    shouldFetchAvailability,
  ]);

  return {
    hotel: dataQueries.hotel,
    wings: dataQueries.wings,
    reservations: dataQueries.reservations,
    loadingHotel: dataQueries.loadingHotel,
    loadingReservations: dataQueries.loadingReservations,
    loadingAvailability,
    availabilityStartIso,
    availabilityEndIso,
    wingMap,
    wingsWithAvailability,
  };
}
