import { useMemo } from "react";
import {
  getAvailabilityWindow,
} from "@/domains/reservations";

type UseTodayAvailabilityParams = {
  weekStartIso: string;
};

export function useTodayAvailability({
  weekStartIso,
}: UseTodayAvailabilityParams) {
  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;

  const reservationRangeStartIso = useMemo(
    () => (weekStartIso < availabilityStartIso ? weekStartIso : availabilityStartIso),
    [weekStartIso, availabilityStartIso],
  );

  return {
    availabilityStartIso,
    availabilityEndIso,
    reservationRangeStartIso,
  };
}
