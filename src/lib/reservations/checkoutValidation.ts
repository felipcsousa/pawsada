import { supabaseServer } from "@/integrations/supabase/serverClient";
import { assertWingAvailability, fetchWingReservations } from "@/lib/reservations/reservationValidation";
import type { WingWithRelations } from "@/lib/supabase/wings";

/**
 * LOOP-05: Validates that extending a checkout date doesn't cause overbooking.
 *
 * This function should be called before updating a reservation's checkout date
 * to ensure the wing has availability for the extended nights.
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
}: {
    reservationId: string;
    wingId: string;
    hotelId: string;
    currentCheckInDate: string;
    currentCheckOutDate: string;
    newCheckOutDate: string;
    petCount: number;
    tutorId: string | null;
}): Promise<{ valid: true } | { valid: false; message: string }> {
    // No extension, skip validation
    if (newCheckOutDate <= currentCheckOutDate) {
        return { valid: true };
    }

    // Fetch wing data
    const { data: wing, error: wingError } = await supabaseServer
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
    });

    // Filter out the current reservation from the list
    const otherReservations = existingReservations.filter(
        (r) => r.id !== reservationId
    );

    // Check availability for extended nights only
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
