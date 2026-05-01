import { buildHotelUpsertPayload, saveHotelDraft, checkSlugAvailability } from "../hotels";
import { supabase } from "@/integrations/supabase/client";
import { generateSlug } from "@/lib/utils/slug";

jest.mock("@/integrations/supabase/client", () => ({
    supabase: {
        from: jest.fn(),
    },
}));

jest.mock("@/lib/utils/slug", () => ({
    generateSlug: jest.fn().mockReturnValue("mock-slug"),
    suggestAlternativeSlugs: jest.fn().mockReturnValue(["mock-slug-1"]),
}));

describe("hotels domain repository", () => {
    const mockOwnerId = "owner-123";
    const mockHotelId = "hotel-456";

    const mockStep1 = {
        hotelName: "Mock Hotel",
        address: {
            cep: "12345678",
            street: "Rua Um",
            number: "10",
            neighborhood: "Centro",
            city: "São Paulo",
            state: "SP",
        },
        whatsapp: "11999999999",
        showWhatsappPublic: true,
        email: "hotel@mock.com",
        showEmailPublic: true,
        checkInTime: "14:00",
        checkOutTime: "12:00",
        showHoursPublic: true,
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("buildHotelUpsertPayload", () => {
        it("correctly maps input to payload", () => {
            const input = {
                ownerId: mockOwnerId,
                step1: mockStep1,
            };

            const payload = buildHotelUpsertPayload(input);

            expect(payload.owner_id).toBe(mockOwnerId);
            expect(payload.name).toBe("Mock Hotel");
            expect(payload.slug).toBe("mock-slug");
            expect(payload.requires_vaccination).toBe(true);
        });
    });

    describe("saveHotelDraft", () => {
        it("upserts hotel draft and returns data", async () => {
            const input = { ownerId: mockOwnerId, step1: mockStep1 };
            const mockResultData = { id: mockHotelId, ...mockStep1 };

            const mockUpsert = jest.fn().mockReturnThis();
            const mockSelect = jest.fn().mockReturnThis();
            const mockMaybeSingle = jest.fn().mockResolvedValue({ data: mockResultData, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                upsert: mockUpsert,
                select: mockSelect,
                maybeSingle: mockMaybeSingle,
            });

            const result = await saveHotelDraft(input);

            expect(supabase.from).toHaveBeenCalledWith("hotels");
            expect(mockUpsert).toHaveBeenCalledWith(expect.objectContaining({ owner_id: mockOwnerId }), { onConflict: "owner_id" });
            expect(result).toEqual(mockResultData);
        });
    });

    describe("checkSlugAvailability", () => {
        it("returns available: true if slug is not taken", async () => {
            (supabase.from as jest.Mock).mockReturnValue({
                select: jest.fn().mockReturnThis(),
                eq: jest.fn().mockReturnThis(),
                maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
            });

            const result = await checkSlugAvailability("new-slug");

            expect(result).toEqual({ available: true, suggestions: [] });
        });

        it("returns available: false with suggestions if slug is taken", async () => {
            (supabase.from as jest.Mock).mockReturnValue({
                select: jest.fn().mockReturnThis(),
                eq: jest.fn().mockReturnThis(),
                maybeSingle: jest.fn().mockResolvedValue({ data: { id: "other-hotel" }, error: null }),
            });

            const result = await checkSlugAvailability("taken-slug");

            expect(result.available).toBe(false);
            expect(result.suggestions).toEqual(["mock-slug-1"]);
        });

        it("returns available: true if slug belongs to current hotel (ignoreHotelId)", async () => {
            (supabase.from as jest.Mock).mockReturnValue({
                select: jest.fn().mockReturnThis(),
                eq: jest.fn().mockReturnThis(),
                maybeSingle: jest.fn().mockResolvedValue({ data: { id: mockHotelId }, error: null }),
            });

            const result = await checkSlugAvailability("my-slug", mockHotelId);

            expect(result.available).toBe(true);
        });
    });
});
