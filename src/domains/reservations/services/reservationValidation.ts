import { addDays, parseISO } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { WingWithRelations } from "@/lib/supabase/wings";

export type ReservationStatus = Database["public"]["Enums"]["reservation_status"];

export type WingReservationSnapshot = {
    id: string;
    status: ReservationStatus;
    pet_count: number;
    check_in_date: string;
    check_out_date: string;
    hold_expires_at: string | null;
    tutor_id: string | null;
};

/**
 * Fetches wing reservations for availability checking.
 * SEC-03: Now requires an explicit client to be passed (DI pattern).
 */
export async function fetchWingReservations({
    hotelId,
    wingId,
    cache,
    dateRange,
    client,
}: {
    hotelId: string;
    wingId: string;
    cache: Map<string, Array<WingReservationSnapshot>>;
    dateRange?: { start: string; end: string };
    client: SupabaseClient<Database>;
}) {
    const cacheKey = dateRange ? `${wingId}:${dateRange.start}:${dateRange.end}` : wingId;
    if (cache.has(cacheKey)) {
        return cache.get(cacheKey)!;
    }

    let query = client
        .from("hotel_reservations")
        .select("id, status, pet_count, check_in_date, check_out_date, hold_expires_at, tutor_id")
        .eq("hotel_id", hotelId)
        .eq("wing_id", wingId)
        .in("status", ["pending_owner_confirmation", "owner_contacted", "confirmed"]);

    if (dateRange) {
        query = query.lte("check_in_date", dateRange.end).gte("check_out_date", dateRange.start);
    }

    const { data, error } = await query;

    if (error) {
        throw error;
    }

    const payload = (data ?? []) as WingReservationSnapshot[];
    cache.set(cacheKey, payload);
    return payload;
}

export function assertWingAvailability({
    reservations,
    wing,
    checkInDate,
    checkOutDate,
    petCount,
    tutorId,
}: {
    reservations: WingReservationSnapshot[];
    wing: WingWithRelations;
    checkInDate: string;
    checkOutDate: string;
    petCount: number;
    tutorId: string;
}) {
    // Simplified mode: skip capacity validation entirely
    if (!wing.capacity_control) {
        return;
    }

    const nights = buildNightRange(checkInDate, checkOutDate);
    const exclusiveUse = wing.sharing_policy !== "mixed";

    const nowTime = Date.now();

    nights.forEach((nightIso) => {
        let hardReserved = 0;
        let hasExclusiveConflict = false;

        reservations.forEach((reservation) => {
            if (!isDateWithinReservation(nightIso, reservation.check_in_date, reservation.check_out_date)) return;
            if (reservation.status === "confirmed" || reservation.status === "owner_contacted") {
                hardReserved += reservation.pet_count;
                if (
                    exclusiveUse &&
                    (!reservation.tutor_id || reservation.tutor_id !== tutorId)
                ) {
                    hasExclusiveConflict = true;
                }
                return;
            }

            if (
                exclusiveUse &&
                reservation.status === "pending_owner_confirmation" &&
                isHoldActive(reservation.hold_expires_at, nowTime)
            ) {
                if (!reservation.tutor_id || reservation.tutor_id !== tutorId) {
                    hasExclusiveConflict = true;
                }
            }
        });

        if (hasExclusiveConflict) {
            throw new Error(`Sem disponibilidade suficiente em ${wing.name} para ${nightIso}.`);
        }

        if (hardReserved + petCount > wing.max_pets) {
            throw new Error(`Sem disponibilidade suficiente em ${wing.name} para ${nightIso}.`);
        }
    });
}

function isHoldActive(holdExpiresAt: string | null, nowTime: number) {
    if (!holdExpiresAt) return false;
    // Fast path native parsing for standard ISO string
    return new Date(holdExpiresAt).getTime() > nowTime;
}

function buildNightRange(checkInIso: string, checkOutIso: string) {
    const start = parseISO(checkInIso);
    const end = addDays(parseISO(checkOutIso), -1);
    if (end < start) return [];

    const range: string[] = [];
    let current = start;
    while (current <= end) {
        range.push(current.toISOString().slice(0, 10));
        current = addDays(current, 1);
    }
    return range;
}

function isDateWithinReservation(targetIso: string, startIso: string, endIso: string) {
    return targetIso >= startIso.substring(0, 10) && targetIso < endIso.substring(0, 10);
}

export function isRangeBlocked(wing: WingWithRelations, checkInIso: string, checkOutIso: string) {
    if (!wing.blocked_periods?.length) return false;
    const startIso = checkInIso.substring(0, 10);
    const endIso = checkOutIso.substring(0, 10);

    return wing.blocked_periods.some((period) => {
        return period.start_date.substring(0, 10) < endIso && startIso <= period.end_date.substring(0, 10);
    });
}
