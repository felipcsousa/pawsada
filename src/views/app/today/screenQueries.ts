import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  buildAvailabilityPayloads,
  createCapacityContext,
  fetchReservations,
  reservationKeys,
  type WingAvailabilityPayload,
} from "@/domains/reservations";
import { useTodayDataQueries } from "./useTodayDataQueries";
import { useTodayAvailability } from "./useTodayAvailability";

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
  const { availabilityStartIso, availabilityEndIso, reservationRangeStartIso } = useTodayAvailability({
    weekStartIso,
  });

  const dataQueries = useTodayDataQueries({
    user,
    weekStartIso,
    activitySinceIso,
    reservationRangeStartIso,
    availabilityEndIso,
  });

  const capacityContext = useMemo(
    () => createCapacityContext(reservationRangeStartIso, availabilityEndIso),
    [reservationRangeStartIso, availabilityEndIso],
  );

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!dataQueries.wings.length) return [];
    return buildAvailabilityPayloads({
      wings: dataQueries.wings,
      reservations: dataQueries.reservations,
      startDate: reservationRangeStartIso,
      endDate: availabilityEndIso,
      alertThreshold: dataQueries.hotelRecord?.capacity_alert_threshold ?? 80,
      context: capacityContext,
    });
  }, [
    dataQueries.wings,
    dataQueries.reservations,
    reservationRangeStartIso,
    availabilityEndIso,
    dataQueries.hotelRecord?.capacity_alert_threshold,
    capacityContext,
  ]);

  return {
    hotelRecord: dataQueries.hotelRecord,
    wings: dataQueries.wings,
    reservations: dataQueries.reservations,
    loadingWings: dataQueries.loadingWings,
    loadingReservations: dataQueries.loadingReservations,
    activityEvents: dataQueries.activityEvents,
    loadingActivity: dataQueries.loadingActivity,
    activityError: dataQueries.activityError,
    availabilityStartIso,
    availabilityEndIso,
    reservationRangeStartIso,
    wingsWithAvailability,
  };
}
