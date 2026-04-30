import { useState, useMemo, useEffect } from "react";
import type { Database } from "@/integrations/supabase/types";
import { calculateStayQuote } from "@/lib/capacity/capacityEngine";
import {
    deriveSpeciesOptions,
    determineAllocation,
    getAllocationValidationMessage,
    addDaysISO,
    buildNightRange,
} from "@/lib/reservations/newReservationHelpers";
import { type WingAvailabilityPayload } from "@/domains/reservations";

export type ReservationSelectionProps = {
    wings: WingAvailabilityPayload[];
    availabilityStart: string;
    availabilityEnd: string;
    initialPetCount?: number;
    /** 
     * When true, requires explicit wing selection instead of auto-allocation.
     * Useful for simplified mode or when wings have different prices.
     */
    requireExplicitSelection?: boolean;
};

export function useReservationSelection({
    wings,
    availabilityStart,
    availabilityEnd,
    initialPetCount = 1,
    requireExplicitSelection = false,
}: ReservationSelectionProps) {
    const [species, setSpecies] = useState<Database["public"]["Enums"]["pet_species"]>("dog");
    const [petCount, setPetCount] = useState(initialPetCount);
    const [checkIn, setCheckIn] = useState(availabilityStart);
    const [checkOut, setCheckOut] = useState(() => {
        const candidate = addDaysISO(availabilityStart, 1);
        return candidate > availabilityEnd ? availabilityEnd : candidate;
    });
    const [selectedWingId, setSelectedWingId] = useState<string | null>(null);

    const speciesOptions = useMemo(() => deriveSpeciesOptions(wings), [wings]);

    // Filter wings by selected species
    const wingsForSpecies = useMemo(
        () => wings.filter((w) => w.allowed_species.includes(species)),
        [wings, species],
    );

    // Auto-select first wing when requiring explicit selection and none selected
    // REMOVED: explicit mode must block auto-allocation until user selects

    // Reset wing selection when species changes if current wing doesn't support it
    useEffect(() => {
        if (selectedWingId) {
            const wing = wings.find((w) => w.id === selectedWingId);
            if (wing && !wing.allowed_species.includes(species)) {
                const fallback = wingsForSpecies[0];
                setSelectedWingId(fallback?.id ?? null);
            }
        }
    }, [species, selectedWingId, wings, wingsForSpecies]);

    useEffect(() => {
        if (speciesOptions.length && !speciesOptions.includes(species)) {
            setSpecies(speciesOptions[0]);
        }
    }, [speciesOptions, species]);

    useEffect(() => {
        setCheckOut((current) => {
            const minCheckout = (() => {
                const candidate = addDaysISO(checkIn, 1);
                return candidate > availabilityEnd ? availabilityEnd : candidate;
            })();
            if (current < minCheckout) return minCheckout;
            if (current > availabilityEnd) return availabilityEnd;
            return current;
        });
    }, [availabilityEnd, checkIn]);

    // Explicit allocation (for simplified mode or manual selection)
    const explicitAllocation = useMemo(() => {
        if (requireExplicitSelection && !selectedWingId) {
            return { status: "unavailable" as const, reason: "WING_SELECTION_REQUIRED" as const };
        }
        if (!requireExplicitSelection || !selectedWingId) return null;
        const wing = wings.find((w) => w.id === selectedWingId);
        if (!wing) return null;

        // Validate: check for blocked periods and managed capacity limits
        if (wing.capacity_control) {
            const reservationLimit = wing.max_pets_per_reservation ?? wing.max_pets;
            if (petCount > reservationLimit) {
                return {
                    status: "unavailable" as const,
                    reason: "EXCEEDS_CAPACITY" as const,
                    capacity: reservationLimit,
                };
            }
        }

        // Validate: check for blocked periods
        const nights = buildNightRange(checkIn, checkOut);

        // ⚡ Bolt: Replace O(N*M) nested loop find() with O(N+M) Map lookup
        const availabilityMap = new Map<string, typeof wing.availability[0]>();
        for (let i = 0; i < wing.availability.length; i++) {
            const item = wing.availability[i];
            availabilityMap.set(item.date, item);
        }

        for (const date of nights) {
            const day = availabilityMap.get(date);
            if (day?.status === "blocked") {
                return {
                    status: "unavailable" as const,
                    reason: "DATES_UNAVAILABLE" as const,
                };
            }
            // For managed mode, also check capacity
            if (wing.capacity_control && day) {
                const remaining = day.remainingPets ?? wing.max_pets;
                if (remaining < petCount) {
                    return {
                        status: "unavailable" as const,
                        reason: "EXCEEDS_CAPACITY" as const,
                        capacity: remaining,
                    };
                }
            }
        }

        return {
            status: "success" as const,
            assignments: [{ wing, petCount }],
        };
    }, [requireExplicitSelection, selectedWingId, wings, petCount, checkIn, checkOut]);

    // Auto allocation (original behavior)
    const autoAllocation = useMemo(
        () =>
            determineAllocation({
                wings,
                species,
                petCount,
                checkIn,
                checkOut,
            }),
        [wings, species, petCount, checkIn, checkOut],
    );

    // Use explicit allocation if available, otherwise auto
    const allocation = explicitAllocation ?? autoAllocation;

    const quote = useMemo(() => {
        if (allocation.status !== "success") return null;
        const assignmentQuotes = allocation.assignments
            .map((assignment) => {
                const baseQuote = calculateStayQuote({
                    wing: assignment.wing,
                    petCount: assignment.petCount,
                    checkInDate: checkIn,
                    checkOutDate: checkOut,
                    pricingTiers: assignment.wing.pricing_tiers,
                    specialRates: assignment.wing.special_rates,
                });
                if (!baseQuote) return null;
                return {
                    totalAmount: baseQuote.totalAmount,
                    totalNights: baseQuote.totalNights,
                };
            })
            .filter(Boolean) as Array<{ totalAmount: number; totalNights: number }>;

        if (!assignmentQuotes.length) return null;

        const totalAmount = assignmentQuotes.reduce((sum, item) => sum + item.totalAmount, 0);
        const totalNights = assignmentQuotes[0].totalNights;

        return {
            totalAmount,
            totalNights,
            allocationCount: allocation.assignments.length,
        };
    }, [allocation, checkIn, checkOut]);

    const validationMessage = useMemo(() => getAllocationValidationMessage(allocation), [allocation]);

    return {
        species,
        setSpecies,
        petCount,
        setPetCount,
        checkIn,
        setCheckIn,
        checkOut,
        setCheckOut,
        speciesOptions,
        allocation,
        quote,
        validationMessage,
        // New: explicit wing selection for simplified mode
        selectedWingId,
        setSelectedWingId,
        wingsForSpecies,
    };
}
