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
};

export function useReservationSelection({
    wings,
    availabilityStart,
    availabilityEnd,
    initialPetCount = 1,
}: ReservationSelectionProps) {
    const [species, setSpecies] = useState<Database["public"]["Enums"]["pet_species"]>("dog");
    const [petCount, setPetCount] = useState(initialPetCount);
    const [checkIn, setCheckIn] = useState(availabilityStart);
    const [checkOut, setCheckOut] = useState(() => {
        const candidate = addDaysISO(availabilityStart, 1);
        return candidate > availabilityEnd ? availabilityEnd : candidate;
    });

    const speciesOptions = useMemo(() => deriveSpeciesOptions(wings), [wings]);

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

    const allocation = useMemo(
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
    };
}
