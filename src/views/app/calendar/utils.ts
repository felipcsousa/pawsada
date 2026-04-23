import {
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  format,
  isSameMonth,
  addDays,
} from "date-fns";
import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";
import type { CalendarDayMetrics, CalendarMonthModel, CalendarStatusFilter } from "./types";
import { getCalendarQuickAction } from "./actionRules";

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
  const dayIso = getIsoDate(dayDate);
  // PERF: check_in_date and check_out_date are already local ISO dates (YYYY-MM-DD),
  // skip expensive parseISO -> format conversion
  const checkInIso = reservation.check_in_date.substring(0, 10);
  const checkOutIso = reservation.check_out_date.substring(0, 10);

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

// Helper function to calculate actionable reservation metrics
function calculateActionableMetrics(
  dayReservations: ReservationRecord[],
  allFilteredReservations: ReservationRecord[],
  dayIso: string
): {
  actionableReservations: ReservationRecord[];
  totalActionableCount: number;
  primaryActionType: 'pending' | 'checkin' | 'checkout' | null;
  completedActionsCount: number;
  hasHistoricalActivity: boolean;
} {
  // Get actionable reservations from dayReservations (pending actions)
  // Filter out reservations that are checked_in but not on their checkout day
  // (check_out action is only actionable on the actual checkout date)
  const actionableFromDayReservations = dayReservations.filter((r) => {
    const action = getCalendarQuickAction(r, dayIso);
    if (!action) return false;

    // If the action is check_out, only count it if today is the checkout date
    if (action.kind === "stay" && action.stayAction === "check_out") {
      return r.check_out_date === dayIso;
    }

    return true;
  });

  // Also include reservations with status changes today (like owner_contacted)
  // These might not be in dayReservations if the status change happened before the stay period
  const actionableFromStatusChanges = allFilteredReservations.filter((r) => {
    const action = getCalendarQuickAction(r, dayIso);
    if (!action) return false;

    // Only include if status changed today
    if (r.last_status_changed_at &&
        r.last_status_changed_at.substring(0, 10) === dayIso) {
      return true;
    }

    return false;
  });

  // Combine and deduplicate
  // ⚡ Bolt Optimization: Use a Set to track seen IDs for O(1) lookups instead of O(N) Array.prototype.find().
  // Impact: Reduces actionable reservations deduplication from O(N*M) to O(N+M).
  const actionableReservations = [...actionableFromDayReservations];
  const seenIds = new Set(actionableReservations.map((ar) => ar.id));
  actionableFromStatusChanges.forEach((r) => {
    if (!seenIds.has(r.id)) {
      actionableReservations.push(r);
      seenIds.add(r.id);
    }
  });

  // Also check for checkouts on this specific day (checkout day is not in dayReservations)
  // Only count as actionable if checkout hasn't happened yet (no actual_check_out_at)
  const checkoutReservations = allFilteredReservations.filter((r) =>
    r.check_out_date === dayIso &&
    r.status === "confirmed" &&
    r.stay_status === "checked_in" &&
    !r.actual_check_out_at
  );

  const allActionable = [...actionableReservations, ...checkoutReservations];
  const totalActionableCount = allActionable.length;

  // Determine primary action type by priority: pending > checkin > checkout
  // Also include owner_contacted as pending priority
  let primaryActionType: 'pending' | 'checkin' | 'checkout' | null = null;

  // Check for pending actions in dayReservations AND in reservations with status changes today
  const hasPending = dayReservations.some((r) =>
    r.status === "pending_owner_confirmation" || r.status === "owner_contacted"
  ) || allFilteredReservations.some((r) =>
    (r.status === "pending_owner_confirmation" || r.status === "owner_contacted") &&
    r.last_status_changed_at &&
    r.last_status_changed_at.substring(0, 10) === dayIso
  );
  const hasCheckin = dayReservations.some((r) =>
    r.status === "confirmed" && r.stay_status === "not_arrived"
  );
  const hasCheckout = checkoutReservations.length > 0;

  if (hasPending) {
    primaryActionType = "pending";
  } else if (hasCheckin) {
    primaryActionType = "checkin";
  } else if (hasCheckout) {
    primaryActionType = "checkout";
  }

  // Calculate completed actions (historical activity on this day)
  // Check for actual check-ins, check-outs, or status changes that happened on this day
  const completedActions = allFilteredReservations.filter((r) => {
    // Check-in completed on this day
    const checkInCompleted = r.actual_check_in_at &&
      r.actual_check_in_at.substring(0, 10) === dayIso;

    // Check-out completed on this day
    const checkOutCompleted = r.actual_check_out_at &&
      r.actual_check_out_at.substring(0, 10) === dayIso;

    // Status change happened on this day (for owner_contacted, confirmed, etc.)
    const statusChangedToday = r.last_status_changed_at &&
      r.last_status_changed_at.substring(0, 10) === dayIso;

    // No-show marked on this day
    const noShowMarked = r.stay_status === "no_show" &&
      r.last_status_changed_at &&
      r.last_status_changed_at.substring(0, 10) === dayIso;

    return checkInCompleted || checkOutCompleted || statusChangedToday || noShowMarked;
  });

  const completedActionsCount = completedActions.length;
  const hasHistoricalActivity = completedActionsCount > 0;

  return {
    actionableReservations: allActionable,
    totalActionableCount,
    primaryActionType,
    completedActionsCount,
    hasHistoricalActivity,
  };
}

// Helper function to calculate activity reservations (those with completed actions on a specific day)
function calculateActivityReservations(
  allFilteredReservations: ReservationRecord[],
  dayIso: string
): ReservationRecord[] {
  return allFilteredReservations.filter((r) => {
    // Check-in completed on this day
    const checkInCompleted = r.actual_check_in_at &&
      r.actual_check_in_at.substring(0, 10) === dayIso;

    // Check-out completed on this day
    const checkOutCompleted = r.actual_check_out_at &&
      r.actual_check_out_at.substring(0, 10) === dayIso;

    // Status change happened on this day
    const statusChangedToday = r.last_status_changed_at &&
      r.last_status_changed_at.substring(0, 10) === dayIso;

    // No-show marked on this day
    const noShowMarked = r.stay_status === "no_show" &&
      r.last_status_changed_at &&
      r.last_status_changed_at.substring(0, 10) === dayIso;

    return checkInCompleted || checkOutCompleted || statusChangedToday || noShowMarked;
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

    // Calculate actionable metrics
    const actionableMetrics = calculateActionableMetrics(dayReservations, filteredReservations, isoDate);

    // Calculate activity reservations (for historical view)
    const activityReservations = calculateActivityReservations(filteredReservations, isoDate);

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
      // Action indicator fields - pending
      actionableReservations: actionableMetrics.actionableReservations,
      totalActionableCount: actionableMetrics.totalActionableCount,
      primaryActionType: actionableMetrics.primaryActionType,
      // Historical activity - completed
      completedActionsCount: actionableMetrics.completedActionsCount,
      hasHistoricalActivity: actionableMetrics.hasHistoricalActivity,
      // Activity reservations - those with completed actions on this day
      activityReservations,
      totalActivityCount: activityReservations.length,
    };
  });

  const dayMap: Record<string, CalendarDayMetrics> = {};
  days.forEach((day) => {
    dayMap[day.isoDate] = day;
  });

  // Reservations whose checkout date is the selected date and still need checkout action.
  // These are NOT in dayReservations because reservationCoversDay uses checkIn <= day < checkOut (exclusive).
  const selectedDayCheckoutReservations = selectedDate
    ? filteredReservations.filter((r) =>
        r.check_out_date === selectedDate &&
        r.status === "confirmed" &&
        r.stay_status === "checked_in" &&
        !r.actual_check_out_at,
      )
    : [];

  const selectedDayReservations: ReservationRecord[] = [];
  if (selectedDate) {
    // ⚡ Bolt Optimization: Use a Set to track seen IDs to deduplicate the combined array in O(N).
    // Impact: Reduces complexity from O(N^2) using .filter() + .findIndex() to O(N).
    const combinedReservations = [
      ...(dayMap[selectedDate]?.reservations ?? []),
      ...(dayMap[selectedDate]?.activityReservations ?? []),
      ...selectedDayCheckoutReservations,
    ];
    const seenIds = new Set<string>();
    for (const r of combinedReservations) {
      if (!seenIds.has(r.id)) {
        selectedDayReservations.push(r);
        seenIds.add(r.id);
      }
    }
  }

  return {
    days,
    dayMap,
    selectedDayReservations,
  };
}
