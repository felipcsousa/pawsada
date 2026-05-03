import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import { fetchWingsByHotel, type WingWithRelations, wingKeys } from "@/domains/wings";
import {
  buildAvailabilityPayloads,
  createCapacityContext,
  fetchReservations,
  getAvailabilityWindow,
  reservationKeys,
  type ReservationRecord,
  type WingAvailabilityPayload,
} from "@/domains/reservations";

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
  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;

  const capacityContext = useMemo(
    () => createCapacityContext(availabilityStartIso, availabilityEndIso),
    [availabilityStartIso, availabilityEndIso],
  );

  const { data: hotel, isLoading: loadingHotel } = useQuery({
    queryKey: hotelKeys.byOwner(user?.id),
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [] } = useQuery({
    queryKey: wingKeys.byHotel(hotel?.id),
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  const {
    data: reservations = [],
    isLoading: loadingReservations,
  } = useQuery({
    queryKey: reservationKeys.byHotelAndWindow(hotel?.id, startIso, endIso),
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: startIso,
        endDate: endIso,
      }),
    enabled: Boolean(hotel?.id),
  });

  const shouldFetchAvailability = isNewReservationOpen || hasNewReservationOpened;

  const {
    data: availabilityReservations = [],
    isLoading: loadingAvailability,
  } = useQuery({
    queryKey: reservationKeys.availabilityByHotelAndWindow(hotel?.id, availabilityStartIso, availabilityEndIso),
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
      }),
    enabled: Boolean(hotel?.id) && shouldFetchAvailability,
  });

  const wingMap = useMemo(() => {
    const map = new Map<string, WingWithRelations>();
    wings.forEach((wing) => map.set(wing.id, wing));
    return map;
  }, [wings]);

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length || !shouldFetchAvailability) return [];
    return buildAvailabilityPayloads({
      wings,
      reservations: availabilityReservations,
      startDate: availabilityStartIso,
      endDate: availabilityEndIso,
      alertThreshold: hotel?.capacity_alert_threshold ?? 80,
      context: capacityContext,
    });
  }, [
    wings,
    availabilityReservations,
    availabilityStartIso,
    availabilityEndIso,
    hotel?.capacity_alert_threshold,
    capacityContext,
    shouldFetchAvailability,
  ]);

  return {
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
  };
}
