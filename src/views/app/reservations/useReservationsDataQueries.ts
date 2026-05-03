import { useQuery } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import { fetchWingsByHotel, wingKeys } from "@/domains/wings";
import {
  fetchReservations,
  reservationKeys,
} from "@/domains/reservations";

type ReservationsPageUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsDataQueriesParams = {
  user: ReservationsPageUser;
  startIso: string;
  endIso: string;
};

export function useReservationsDataQueries({
  user,
  startIso,
  endIso,
}: UseReservationsDataQueriesParams) {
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

  return {
    hotel,
    wings,
    reservations,
    loadingHotel,
    loadingReservations,
  };
}
