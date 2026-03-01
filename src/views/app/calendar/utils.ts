import {
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  format,
  isSameMonth,
  parseISO,
  addDays,
} from "date-fns";
import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";
import type { CalendarDayMetrics, CalendarMonthModel, CalendarStatusFilter } from "./types";

export type BuildCalendarMonthModelParams = {
  year: number;
  month: number;
  reservations: ReservationRecord[];
  selectedDate: string | null;
  wingFilter: string;
  statusFilter: CalendarStatusFilter;
};

function getIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function isSameDay(date1: Date, date2: Date): boolean {
  return getIsoDate(date1) === getIsoDate(date2);
}

function reservationCoversDay(reservation: ReservationRecord, dayDate: Date): boolean {
  const checkInDate = parseISO(reservation.check_in_date);
  const checkOutDate = parseISO(reservation.check_out_date);
  const dayIso = getIsoDate(dayDate);
  const checkInIso = getIsoDate(checkInDate);
  const checkOutIso = getIsoDate(checkOutDate);

  return checkInIso <= dayIso && dayIso < checkOutIso;
}

function isCheckinDay(reservation: ReservationRecord, dayDate: Date): boolean {
  return reservation.check_in_date === getIsoDate(dayDate);
}

function isCheckoutDay(reservation: ReservationRecord, dayDate: Date): boolean {
  return reservation.check_out_date === getIsoDate(dayDate);
}

function filterReservations(
  reservations: ReservationRecord[],
  wingFilter: string,
  statusFilter: CalendarStatusFilter
): ReservationRecord[] {
  return reservations.filter((reservation) => {
    if (wingFilter !== "all" && reservation.wing_id !== wingFilter) {
      return false;
    }

    if (statusFilter !== "all" && reservation.status !== statusFilter) {
      return false;
    }

    return true;
  });
}

export function buildCalendarMonthModel(params: BuildCalendarMonthModelParams): CalendarMonthModel {
  const { year, month, reservations, selectedDate, wingFilter, statusFilter } = params;

  const monthDate = new Date(year, month - 1, 1);
  const monthStart = startOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });

  // Always create a 6-week (42 day) grid
  const gridEnd = addDays(gridStart, 41);

  const gridDays = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const today = new Date();
  const todayIso = getIsoDate(today);

  const filteredReservations = filterReservations(reservations, wingFilter, statusFilter);

  const days: CalendarDayMetrics[] = gridDays.map((dayDate) => {
    const isoDate = getIsoDate(dayDate);
    const dayNumber = dayDate.getDate();
    const isCurrentMonth = isSameMonth(dayDate, monthDate);
    const isToday = isoDate === todayIso;
    const isSelected = isoDate === selectedDate;

    const dayReservations = filteredReservations.filter((reservation) =>
      reservationCoversDay(reservation, dayDate)
    );

    const checkins = dayReservations.filter((r) =>
      isCheckinDay(r, dayDate)
    ).length;

    // Note: checkouts use filteredReservations (not dayReservations) because
    // reservationCoversDay uses checkIn <= day < checkOut, so the checkout day
    // itself is excluded from dayReservations. This is intentional.
    const checkouts = filteredReservations.filter((r) =>
      isCheckoutDay(r, dayDate)
    ).length;

    const inHousePets = dayReservations.reduce(
      (sum, r) => sum + (r.pet_count || 0),
      0
    );

    const pendingCount = dayReservations.filter(
      (r) => r.status === "pending_owner_confirmation"
    ).length;

    return {
      isoDate,
      dayNumber,
      isCurrentMonth,
      isToday,
      isSelected,
      checkins,
      checkouts,
      inHousePets,
      pendingCount,
      reservations: dayReservations,
    };
  });

  const dayMap: Record<string, CalendarDayMetrics> = {};
  days.forEach((day) => {
    dayMap[day.isoDate] = day;
  });

  const selectedDayReservations = selectedDate
    ? dayMap[selectedDate]?.reservations ?? []
    : [];

  return {
    days,
    dayMap,
    selectedDayReservations,
  };
}
