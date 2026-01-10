import { addDays, differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

export const DEFAULT_RESERVATION_WINDOW_PAST_DAYS = 30;
export const DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS = 30;
export const MAX_RESERVATION_WINDOW_DAYS = 90;

export type ReservationWindow = {
  startIso: string;
  endIso: string;
};

type ReservationWindowParams = {
  startIso?: string | null;
  endIso?: string | null;
  referenceDate?: Date;
  defaultPastDays?: number;
  defaultFutureDays?: number;
  maxRangeDays?: number;
};

type ReservationWindowOffsetParams = {
  referenceDate?: Date;
  pastDays: number;
  futureDays: number;
  maxRangeDays?: number;
};

const normalizeDate = (date: Date) => format(date, "yyyy-MM-dd");

const parseIsoDate = (value?: string | null) => {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
};

export function buildReservationWindow(params?: ReservationWindowParams): ReservationWindow {
  const reference = params?.referenceDate ?? new Date();
  const defaultPastDays = params?.defaultPastDays ?? DEFAULT_RESERVATION_WINDOW_PAST_DAYS;
  const defaultFutureDays = params?.defaultFutureDays ?? DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS;
  const maxRangeDays = params?.maxRangeDays ?? MAX_RESERVATION_WINDOW_DAYS;

  let start = parseIsoDate(params?.startIso);
  let end = parseIsoDate(params?.endIso);

  if (!start && !end) {
    start = addDays(reference, -defaultPastDays);
    end = addDays(reference, defaultFutureDays);
  } else if (start && !end) {
    end = addDays(start, defaultFutureDays);
  } else if (!start && end) {
    start = addDays(end, -defaultPastDays);
  }

  if (!start || !end) {
    start = addDays(reference, -defaultPastDays);
    end = addDays(reference, defaultFutureDays);
  }

  if (start > end) {
    const temp = start;
    start = end;
    end = temp;
  }

  if (differenceInCalendarDays(end, start) > maxRangeDays) {
    end = addDays(start, maxRangeDays);
  }

  return { startIso: normalizeDate(start), endIso: normalizeDate(end) };
}

export function buildReservationWindowFromOffsets(params: ReservationWindowOffsetParams): ReservationWindow {
  const reference = params.referenceDate ?? new Date();
  const maxRangeDays = params.maxRangeDays ?? MAX_RESERVATION_WINDOW_DAYS;
  let start = addDays(reference, -Math.max(0, params.pastDays));
  let end = addDays(reference, Math.max(0, params.futureDays));

  if (start > end) {
    const temp = start;
    start = end;
    end = temp;
  }

  if (differenceInCalendarDays(end, start) > maxRangeDays) {
    end = addDays(start, maxRangeDays);
  }

  return { startIso: normalizeDate(start), endIso: normalizeDate(end) };
}

export function areReservationWindowsEqual(a: ReservationWindow, b: ReservationWindow) {
  return a.startIso === b.startIso && a.endIso === b.endIso;
}
