import { useMemo } from "react";
import { format } from "date-fns";
import type { ReservationRecord, HotelActivityEvent } from "@/domains/reservations";
import type { WingWithRelations } from "@/domains/wings";
import type { WingAvailabilityPayload } from "@/domains/reservations";
import { buildWeeklyOccupancyChartData, buildActivityFeedItems } from "./utils";

// ─── Pure helpers (exported for testing) ──────────────────────────────────

export type TodayOverview = {
  checkins: number;
  checkouts: number;
  pending: number;
  inHouse: number;
  revenue: number;
  occupancy: number;
  revenueVariation: number;
};

export function buildTodayOverview(
  reservations: ReservationRecord[],
  wings: WingWithRelations[],
  todayIso: string,
): TodayOverview {
  let checkins = 0;
  let checkouts = 0;
  let pending = 0;
  let inHousePets = 0;
  let totalRevenue = 0;

  for (const reservation of reservations) {
    const stayStatus = reservation.stay_status ?? "not_arrived";

    if (reservation.status === "confirmed" && stayStatus === "not_arrived" && reservation.check_in_date === todayIso) {
      checkins++;
    }
    if (stayStatus === "checked_in" && reservation.check_out_date === todayIso) {
      checkouts++;
    }
    if (reservation.status === "pending_owner_confirmation") {
      pending++;
    }
    if (stayStatus === "checked_in") {
      inHousePets += reservation.pet_count;
    }
    totalRevenue += reservation.final_total_amount ?? reservation.total_amount ?? 0;
  }

  let totalCapacity = 0;
  for (const wing of wings) {
    if (wing.capacity_control !== false) {
      totalCapacity += wing.max_pets ?? 0;
    }
  }

  const occupancyRate = totalCapacity > 0 ? Math.min(100, Math.round((inHousePets / totalCapacity) * 100)) : 0;

  return {
    checkins,
    checkouts,
    pending,
    inHouse: inHousePets,
    revenue: totalRevenue,
    occupancy: occupancyRate,
    revenueVariation: 0,
  };
}

export function checkAllSimplifiedMode(wings: WingWithRelations[]): boolean {
  return wings.length > 0 && wings.every((wing) => !wing.capacity_control);
}

// ─── Hook ─────────────────────────────────────────────────────────────────

type UseTodayViewModelParams = {
  reservations: ReservationRecord[];
  wings: WingWithRelations[];
  wingsWithAvailability: WingAvailabilityPayload[];
  activityEvents: HotelActivityEvent[];
  weekStartIso: string;
  weekEndIso: string;
  todayIso: string;
};

export function useTodayViewModel({
  reservations,
  wings,
  wingsWithAvailability,
  activityEvents,
  weekStartIso,
  weekEndIso,
  todayIso,
}: UseTodayViewModelParams) {
  const isAllSimplifiedMode = useMemo(
    () => checkAllSimplifiedMode(wings),
    [wings],
  );

  const weeklyOccupancy = useMemo(
    () =>
      buildWeeklyOccupancyChartData({
        wings: wingsWithAvailability,
        startIso: weekStartIso,
        endIso: weekEndIso,
      }),
    [wingsWithAvailability, weekStartIso, weekEndIso],
  );

  const activityItems = useMemo(
    () =>
      buildActivityFeedItems({
        events: activityEvents,
        reservations,
        windowDays: 2,
        limit: 8,
      }),
    [activityEvents, reservations],
  );

  const overview = useMemo(
    () => buildTodayOverview(reservations, wings, todayIso),
    [reservations, wings, todayIso],
  );

  return {
    isAllSimplifiedMode,
    weeklyOccupancy,
    activityItems,
    overview,
  };
}
