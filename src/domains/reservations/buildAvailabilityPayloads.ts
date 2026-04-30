import {
  buildWingCalendar,
  createCapacityContext,
  type CapacityContext,
  type AvailabilityReservation,
} from "@/lib/capacity/capacityEngine";
import type { WingAvailabilityDay } from "@/lib/capacity/capacityEngine";
import type { WingWithRelations } from "@/lib/supabase/wings";

export type WingAvailabilityPayload = WingWithRelations & {
  availability: WingAvailabilityDay[];
};

type BuildAvailabilityPayloadsInput = {
  wings: WingWithRelations[];
  reservations: AvailabilityReservation[];
  startDate: string;
  endDate: string;
  alertThreshold: number;
  context?: CapacityContext;
};

/**
 * Pure helper that builds WingAvailabilityPayload[] from wings, reservations,
 * a date window and an alert threshold.
 *
 * Used by internal pages (Today, Reservations) and the public hotel page to
 * ensure identical availability snapshot building.
 */
export function buildAvailabilityPayloads({
  wings,
  reservations,
  startDate,
  endDate,
  alertThreshold,
  context,
}: BuildAvailabilityPayloadsInput): WingAvailabilityPayload[] {
  if (!wings.length) return [];

  const reservationsByWing = new Map<string, AvailabilityReservation[]>();
  for (const r of reservations) {
    if (!r.wing_id) continue;
    const list = reservationsByWing.get(r.wing_id) ?? [];
    list.push(r);
    reservationsByWing.set(r.wing_id, list);
  }

  return wings.map((wing) => ({
    ...wing,
    availability: buildWingCalendar({
      wing,
      reservations: reservationsByWing.get(wing.id) ?? [],
      blockedPeriods: wing.blocked_periods ?? [],
      startDate,
      endDate,
      alertThreshold,
      context,
    }),
  }));
}

export { createCapacityContext, type CapacityContext, type AvailabilityReservation };
