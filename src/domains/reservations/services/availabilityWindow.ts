import { addDays, format } from "date-fns";

export const DEFAULT_CAPACITY_HORIZON_DAYS = 60;

type AvailabilityWindowParams = {
  referenceDate?: Date;
  durationDays?: number;
};

export function getAvailabilityWindow(params?: AvailabilityWindowParams) {
  const reference = params?.referenceDate ? new Date(params.referenceDate) : new Date();
  const duration = params?.durationDays ?? DEFAULT_CAPACITY_HORIZON_DAYS;
  const startIso = format(reference, "yyyy-MM-dd");
  const endIso = format(addDays(reference, duration), "yyyy-MM-dd");
  return { startIso, endIso };
}
