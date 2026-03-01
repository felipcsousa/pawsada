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
};

export type CalendarMonthModel = {
  days: CalendarDayMetrics[];
  dayMap: Record<string, CalendarDayMetrics>;
  selectedDayReservations: ReservationRecord[];
};
