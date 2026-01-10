"use client";

import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
  DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
  MAX_RESERVATION_WINDOW_DAYS,
  areReservationWindowsEqual,
  buildReservationWindow,
  type ReservationWindow,
} from "@/lib/reservations/reservationWindow";

type UseReservationWindowParams = {
  userId?: string | null;
};

const STORAGE_KEY_PREFIX = "reservations-window";
const START_PARAM = "start";
const END_PARAM = "end";
const URL_UPDATE_DEBOUNCE_MS = 300;

/** ISO date regex pattern */
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const getStorageKey = (userId?: string | null) =>
  userId ? `${STORAGE_KEY_PREFIX}:${userId}` : STORAGE_KEY_PREFIX;

/**
 * Validates that a string is a valid ISO date format.
 */
const isValidIsoDate = (value: string): boolean => {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const parsed = new Date(value);
  return !isNaN(parsed.getTime());
};

const safeReadStorage = (storageKey: string) => {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<ReservationWindow>;
    // Validate ISO format for both fields
    if (parsed.startIso && !isValidIsoDate(parsed.startIso)) return null;
    if (parsed.endIso && !isValidIsoDate(parsed.endIso)) return null;
    if (!parsed.startIso && !parsed.endIso) return null;
    return parsed;
  } catch {
    return null;
  }
};

/**
 * Hook to get current date that refreshes when the tab becomes visible.
 * This ensures presets are calculated with a fresh date reference.
 */
function useRefreshingReferenceDate() {
  const [referenceDate, setReferenceDate] = useState(() => new Date());

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Check if the day has changed
        const now = new Date();
        const currentDay = referenceDate.toISOString().slice(0, 10);
        const newDay = now.toISOString().slice(0, 10);
        if (currentDay !== newDay) {
          setReferenceDate(now);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [referenceDate]);

  return referenceDate;
}

export function useReservationWindow(params?: UseReservationWindowParams) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsValue = useMemo(() => searchParams.toString(), [searchParams]);

  // Use refreshing reference date instead of static one
  const referenceDate = useRefreshingReferenceDate();
  const storageKey = useMemo(() => getStorageKey(params?.userId), [params?.userId]);

  // Debounce timer ref
  const urlUpdateTimerRef = useRef<NodeJS.Timeout | null>(null);

  const defaultWindow = useMemo(
    () =>
      buildReservationWindow({
        referenceDate,
        defaultPastDays: DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
        defaultFutureDays: DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
        maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
      }),
    [referenceDate],
  );

  const queryWindow = useMemo(() => {
    const params = new URLSearchParams(searchParamsValue);
    const startIso = params.get(START_PARAM);
    const endIso = params.get(END_PARAM);

    // Validate ISO format from URL
    if (startIso && !isValidIsoDate(startIso)) return null;
    if (endIso && !isValidIsoDate(endIso)) return null;
    if (!startIso && !endIso) return null;

    return buildReservationWindow({
      startIso,
      endIso,
      referenceDate,
      defaultPastDays: DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
      defaultFutureDays: DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
      maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
    });
  }, [referenceDate, searchParamsValue]);

  const [windowState, setWindowState] = useState<ReservationWindow>(queryWindow ?? defaultWindow);

  const persistWindow = useCallback(
    (next: ReservationWindow) => {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    },
    [storageKey],
  );

  /**
   * Debounced URL update to avoid excessive history entries.
   */
  const updateUrl = useCallback(
    (next: ReservationWindow) => {
      // Clear any pending update
      if (urlUpdateTimerRef.current) {
        clearTimeout(urlUpdateTimerRef.current);
      }

      urlUpdateTimerRef.current = setTimeout(() => {
        const params = new URLSearchParams(searchParamsValue);
        params.set(START_PARAM, next.startIso);
        params.set(END_PARAM, next.endIso);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }, URL_UPDATE_DEBOUNCE_MS);
    },
    [pathname, router, searchParamsValue],
  );

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (urlUpdateTimerRef.current) {
        clearTimeout(urlUpdateTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (queryWindow) {
      setWindowState(queryWindow);
      persistWindow(queryWindow);
      return;
    }

    const stored = safeReadStorage(storageKey);
    if (stored) {
      const normalized = buildReservationWindow({
        startIso: stored.startIso,
        endIso: stored.endIso,
        referenceDate,
        defaultPastDays: DEFAULT_RESERVATION_WINDOW_PAST_DAYS,
        defaultFutureDays: DEFAULT_RESERVATION_WINDOW_FUTURE_DAYS,
        maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
      });
      setWindowState(normalized);
      persistWindow(normalized);
      updateUrl(normalized);
      return;
    }

    setWindowState(defaultWindow);
    persistWindow(defaultWindow);
    updateUrl(defaultWindow);
  }, [defaultWindow, persistWindow, queryWindow, referenceDate, storageKey, updateUrl]);

  const setWindow = useCallback(
    (next: ReservationWindow) => {
      setWindowState((current) => (areReservationWindowsEqual(current, next) ? current : next));
      persistWindow(next);
      updateUrl(next);
    },
    [persistWindow, updateUrl],
  );

  return {
    startIso: windowState.startIso,
    endIso: windowState.endIso,
    setWindow,
  };
}
