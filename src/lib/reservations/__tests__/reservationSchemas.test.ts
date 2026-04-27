import { publicReservationSchema } from "../reservationSchemas";

describe("publicReservationSchema Security Limits", () => {
    const validBase = {
        checkInDate: "2024-01-01",
        checkOutDate: "2024-01-02",
        petCount: 1,
        tutorName: "John Doe",
        tutorWhatsapp: "11999999999",
        tutorEmail: "john@example.com",
        slug: "my-hotel",
        assignments: [
            {
                wingId: "00000000-0000-0000-0000-000000000000",
                petCount: 1,
                petDetails: [{ name: "Rex", species: "dog" }],
            },
        ],
    };

    it("should reject overly long tutor name", () => {
        const input = {
            ...validBase,
            tutorName: "a".repeat(101), // Limit to 100
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });

    it("should reject overly long whatsapp", () => {
        const input = {
            ...validBase,
            tutorWhatsapp: "1".repeat(21), // Limit to 20
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });

    it("should reject overly long email", () => {
        const input = {
            ...validBase,
            tutorEmail: "a".repeat(250) + "@example.com", // Limit to 255 total
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });

    it("should reject overly long pet name", () => {
        const input = {
            ...validBase,
            assignments: [
                {
                    ...validBase.assignments[0],
                    petDetails: [{ name: "a".repeat(101), species: "dog" }],
                },
            ],
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });

    it("should reject overly long slug", () => {
        const input = {
            ...validBase,
            slug: "a".repeat(101),
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });

    it("should reject too many assignments", () => {
        const input = {
            ...validBase,
            assignments: Array(21).fill(validBase.assignments[0]), // Limit to 20
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });
});

describe("Date String Length Security Limits", () => {
    const validBase = {
        checkInDate: "2024-01-01",
        checkOutDate: "2024-01-02",
        petCount: 1,
        tutorName: "John Doe",
        tutorWhatsapp: "11999999999",
        tutorEmail: "john@example.com",
        slug: "my-hotel",
        assignments: [
            {
                wingId: "00000000-0000-0000-0000-000000000000",
                petCount: 1,
                petDetails: [{ name: "Rex", species: "dog" }],
            },
        ],
    };

    it("should reject overly long date strings to prevent ReDoS", () => {
        const input = {
            ...validBase,
            checkInDate: "2024-01-01T00:00:00.000Z", // Length 24
        };
        const result = publicReservationSchema.safeParse(input);
        expect(result.success).toBe(false);
    });
});
