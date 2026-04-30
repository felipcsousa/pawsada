import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { assertWingAvailability, fetchWingReservations } from "@/domains/reservations/services/reservationValidation";
import type { WingWithRelations } from "@/lib/supabase/wings";

/**
 * LOOP-05: Validates that extending a checkout date doesn't cause overbooking.
 *
 * This function should be called before updating a reservation's checkout date
 * to ensure the wing has availability for the extended nights.
 * 
 * SEC-03: Now requires an explicit client to be passed (DI pattern).
 */
export async function validateCheckoutExtension({
    reservationId,
    wingId,
    hotelId,
    currentCheckInDate,
    currentCheckOutDate,
    newCheckOutDate,
    petCount,
    tutorId,
    client,
}: {
    reservationId: string;
    wingId: string;
    hotelId: string;
    currentCheckInDate: string;
    currentCheckOutDate: string;
    newCheckOutDate: string;
    petCount: number;
    tutorId: string | null;
    client: SupabaseClient<Database>;
}): Promise<{ valid: true } | { valid: false; message: string }> {
    // No extension, skip validation
    if (newCheckOutDate <= currentCheckOutDate) {
        return { valid: true };
    }

    // Fetch wing data
    const { data: wing, error: wingError } = await client
        .from("hotel_wings")
        .select(
            "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)"
        )
        .eq("id", wingId)
        .eq("is_active", true)
        .maybeSingle<WingWithRelations>();

    if (wingError) {
        throw wingError;
    }

    if (!wing) {
        return { valid: false, message: "Ala não encontrada ou está inativa." };
    }

    // Fetch existing reservations for the extended period
    const cache = new Map();
    const existingReservations = await fetchWingReservations({
        hotelId,
        wingId,
        cache,
        dateRange: {
            start: currentCheckOutDate, // Start from original checkout
            end: newCheckOutDate, // To new checkout
        },
        client,
    });

    // Filter out the current reservation from the list
    const otherReservations = existingReservations.filter(
        (r) => r.id !== reservationId
    );

    // Check for blocked periods (applies to both managed and simplified modes)
    const { isRangeBlocked } = await import("@/domains/reservations/services/reservationValidation");
    if (isRangeBlocked(wing, currentCheckOutDate, newCheckOutDate)) {
        return { valid: false, message: "O período de extensão inclui datas bloqueadas." };
    }

    // Check availability for extended nights only (skipped in simplified mode by assertWingAvailability)
    try {
        assertWingAvailability({
            reservations: otherReservations,
            wing,
            checkInDate: currentCheckOutDate, // The extended period starts at original checkout
            checkOutDate: newCheckOutDate,
            petCount,
            tutorId: tutorId ?? "",
        });
        return { valid: true };
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "Não há disponibilidade para estender a estadia.";
        return { valid: false, message };
    }
}
