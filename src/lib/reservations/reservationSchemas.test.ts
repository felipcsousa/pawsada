
import { publicReservationSchema } from "./reservationSchemas";

describe("Reservation Schemas", () => {
    it("should reject reservations longer than MAX_DURATION days", () => {
        const longReservation = {
            checkInDate: "2024-01-01",
            checkOutDate: "2025-01-01", // 1 year
            petCount: 1,
            tutorName: "Test Tutor",
            tutorWhatsapp: "1234567890",
            assignments: [
                {
                    wingId: "00000000-0000-0000-0000-000000000000",
                    petCount: 1,
                    petDetails: [
                        {
                            name: "Rex",
                            species: "dog",
                        },
                    ],
                },
            ],
            slug: "hotel-test",
        };

        const result = publicReservationSchema.safeParse(longReservation);
        expect(result.success).toBe(false);
        if (!result.success) {
            expect(result.error.errors[0].message).toContain("A reserva não pode exceder 90 dias");
        }
    });

    it("should accept valid duration reservations", () => {
        const validReservation = {
            checkInDate: "2024-01-01",
            checkOutDate: "2024-01-10", // 9 days
            petCount: 1,
            tutorName: "Test Tutor",
            tutorWhatsapp: "1234567890",
            assignments: [
                {
                    wingId: "00000000-0000-0000-0000-000000000000",
                    petCount: 1,
                    petDetails: [
                        {
                            name: "Rex",
                            species: "dog",
                        },
                    ],
                },
            ],
            slug: "hotel-test",
        };

        const result = publicReservationSchema.safeParse(validReservation);
        expect(result.success).toBe(true);
    });
});
