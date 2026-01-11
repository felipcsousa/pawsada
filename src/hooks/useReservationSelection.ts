import { useState, useMemo, useEffect } from "react";
import type { Database } from "@/integrations/supabase/types";
import { calculateStayQuote } from "@/lib/capacity/capacityEngine";
import {
    deriveSpeciesOptions,
    determineAllocation,
    getAllocationValidationMessage,
    addDaysISO,
    type WingAvailabilityPayload,
} from "@/lib/reservations/newReservationHelpers";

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
    useEffect(() => {
        if (requireExplicitSelection && !selectedWingId && wingsForSpecies.length > 0) {
            setSelectedWingId(wingsForSpecies[0].id);
        }
    }, [requireExplicitSelection, selectedWingId, wingsForSpecies]);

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
        if (!requireExplicitSelection || !selectedWingId) return null;
        const wing = wings.find((w) => w.id === selectedWingId);
        if (!wing) return null;
        return {
            status: "success" as const,
            assignments: [{ wing, petCount }],
        };
    }, [requireExplicitSelection, selectedWingId, wings, petCount]);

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

