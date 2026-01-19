import {
    determineAllocation,
    getAllocationValidationMessage,
    buildNightRange,
    deriveSpeciesOptions,
} from "../newReservationHelpers";
import type { Database } from "@/integrations/supabase/types";

type PetSpecies = Database["public"]["Enums"]["pet_species"];
type SharingPolicy = Database["public"]["Enums"]["sharing_policy"];

type MockWing = {
    id: string;
    name: string;
    max_pets: number;
    capacity_control: boolean;
    sharing_policy: SharingPolicy;
    allowed_species: PetSpecies[];
    availability: Array<{
        date: string;
        status: string;
        remainingPets: number | null;
    }>;
};

describe("newReservationHelpers", () => {
    const mockWing = (overrides: Partial<MockWing> = {}): MockWing => ({
        id: "wing-1",
        name: "Ala Norte",
        max_pets: 5,
        capacity_control: true,
        sharing_policy: "mixed",
        allowed_species: ["dog"],
        availability: [
            { date: "2023-12-01", status: "open", remainingPets: 5 },
            { date: "2023-12-02", status: "open", remainingPets: 5 },
        ],
        ...overrides,
    });

    describe("determineAllocation", () => {
        it("allocates to a single wing if capacity allows", () => {
            const wings = [mockWing()];
            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 2,
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            expect(result.status).toBe("success");
            if (result.status === "success") {
                expect(result.assignments).toHaveLength(1);
                expect(result.assignments[0].wing.id).toBe("wing-1");
                expect(result.assignments[0].petCount).toBe(2);
            }
        });

        it("returns NO_WINGS_FOR_SPECIES if no wing accepts the pet", () => {
            const wings = [mockWing({ allowed_species: ["cat"] })];
            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 1,
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            expect(result.status).toBe("unavailable");
            if (result.status === "unavailable") {
                expect(result.reason).toBe("NO_WINGS_FOR_SPECIES");
            }
        });

        it("returns EXCEEDS_CAPACITY if requested pets exceed total capacity", () => {
            const wings = [
                mockWing({
                    max_pets: 2,
                    availability: [{ date: "2023-12-01", status: "open", remainingPets: 2 }],
                }),
            ];

            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 5,
                checkIn: "2023-12-01",
                checkOut: "2023-12-02",
            });

            expect(result.status).toBe("unavailable");
            if (result.status === "unavailable") {
                expect(result.reason).toBe("EXCEEDS_CAPACITY");
                expect(result.capacity).toBe(2);
            }
        });

        it("prioritizes exclusive wings if they have enough capacity", () => {
            const wings = [
                mockWing({ id: "mixed", sharing_policy: "mixed", max_pets: 10 }),
                mockWing({ id: "exclusive", sharing_policy: "exclusive", max_pets: 5 }),
            ];

            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 2,
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            expect(result.status).toBe("success");
            if (result.status === "success") {
                expect(result.assignments[0].wing.id).toBe("exclusive");
            }
        });
    });

    describe("buildNightRange", () => {
        it("returns dates between checkin and checkout (excluding checkout day)", () => {
            const range = buildNightRange("2023-12-01", "2023-12-04");
            expect(range).toEqual(["2023-12-01", "2023-12-02", "2023-12-03"]);
        });

        it("returns empty array if checkout is before checkin", () => {
            const range = buildNightRange("2023-12-05", "2023-12-01");
            expect(range).toEqual([]);
        });

        it("returns empty array for same day", () => {
            const range = buildNightRange("2023-12-01", "2023-12-01");
            expect(range).toEqual([]);
        });
    });

    describe("deriveSpeciesOptions", () => {
        it("returns unique species from multiple wings", () => {
            const wings = [
                mockWing({ allowed_species: ["dog"] }),
                mockWing({ allowed_species: ["dog", "cat"] }),
            ];
            const options = deriveSpeciesOptions(wings);
            expect(options).toEqual(["dog", "cat"]);
        });
    });

    describe("getAllocationValidationMessage", () => {
        it("returns correct messages for each error reason", () => {
            expect(getAllocationValidationMessage({ status: "unavailable", reason: "NO_WINGS_FOR_SPECIES" })).toBe(
                "Este hotel ainda não aceita esta espécie."
            );

            expect(
                getAllocationValidationMessage({ status: "unavailable", reason: "EXCEEDS_CAPACITY", capacity: 2 })
            ).toContain("Capacidade total para esta espécie é de 2 pet(s)");
        });
    });

    describe("determineAllocation - simplified mode (capacity_control=false)", () => {
        const mockSimplifiedWing = (overrides: Partial<MockWing> = {}): MockWing => ({
            id: "wing-simplified",
            name: "Ala Simplificada",
            max_pets: 3,
            capacity_control: false,
            sharing_policy: "mixed",
            allowed_species: ["dog"],
            availability: [
                { date: "2023-12-01", status: "open", remainingPets: null },
                { date: "2023-12-02", status: "open", remainingPets: null },
            ],
            ...overrides,
        });

        it("allocates to simplified wing with unlimited capacity", () => {
            const wings = [mockSimplifiedWing()];
            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 100, // Large number that would fail in managed mode
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            // Simplified wings have unlimited capacity, so allocation succeeds
            expect(result.status).toBe("success");
            if (result.status === "success") {
                expect(result.assignments[0].wing.id).toBe("wing-simplified");
                expect(result.assignments[0].petCount).toBe(100);
            }
        });

        it("respects blocked periods even in simplified mode", () => {
            const wings = [
                mockSimplifiedWing({
                    availability: [
                        { date: "2023-12-01", status: "blocked", remainingPets: null },
                        { date: "2023-12-02", status: "blocked", remainingPets: null },
                    ],
                }),
            ];

            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 1,
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            // Blocked periods still prevent allocation
            expect(result.status).toBe("unavailable");
            if (result.status === "unavailable") {
                expect(result.reason).toBe("DATES_UNAVAILABLE");
            }
        });

        it("uses managed wing for automatic allocation when mixed with simplified", () => {
            const wings = [
                mockSimplifiedWing({ id: "simplified" }),
                mockWing({ id: "managed", capacity_control: true }),
            ];

            const result = determineAllocation({
                wings,
                species: "dog",
                petCount: 2,
                checkIn: "2023-12-01",
                checkOut: "2023-12-03",
            });

            expect(result.status).toBe("success");
            if (result.status === "success") {
                // Should allocate to managed wing, not simplified
                expect(result.assignments[0].wing.id).toBe("managed");
            }
        });
    });
});
