import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";

export type CalendarStatusFilter = "all" | ReservationStatus;

export type CalendarDayMetrics = {
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  checkins: number;
  checkouts: number;
  inHousePets: number;
  pendingCount: number;
  reservations: ReservationRecord[];
  // Action indicator fields - pending
  actionableReservations: ReservationRecord[];
  totalActionableCount: number;
  primaryActionType: 'pending' | 'checkin' | 'checkout' | null;
  // Historical activity - completed
  completedActionsCount: number;
  hasHistoricalActivity: boolean;
  // Activity reservations - those with completed actions on this day
  activityReservations: ReservationRecord[];
  totalActivityCount: number;
};

export type CalendarMonthModel = {
  days: CalendarDayMetrics[];
  dayMap: Record<string, CalendarDayMetrics>;
  selectedDayReservations: ReservationRecord[];
};
