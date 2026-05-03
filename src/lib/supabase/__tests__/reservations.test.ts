import { createReservation, fetchReservations, updateReservationStatus, updateReservationStay, type ReservationInput, type ReservationStatus } from "@/domains/reservations";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";


jest.mock("@/integrations/supabase/client", () => ({
    supabase: {
        from: jest.fn(),
    },
}));

describe("reservations supabase wrapper", () => {
    const mockHotelId = "hotel-123";
    const mockReservationId = "res-456";

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe("createReservation", () => {
        it("inserts a new reservation and returns the data", async () => {
            const mockInput: ReservationInput = {
                hotelId: mockHotelId,
                checkInDate: "2023-12-01",
                checkOutDate: "2023-12-05",
                petCount: 1,
                tutorName: "John Doe",
                tutorWhatsapp: "123456789",
            };

            const mockData = { id: mockReservationId, ...mockInput };

            const mockInsert = jest.fn().mockReturnThis();
            const mockSelect = jest.fn().mockReturnThis();
            const mockMaybeSingle = jest.fn().mockResolvedValue({ data: mockData, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                insert: mockInsert,
                select: mockSelect,
                maybeSingle: mockMaybeSingle,
            });

            const result = await createReservation(mockInput);

            expect(supabase.from).toHaveBeenCalledWith("hotel_reservations");
            expect(mockInsert).toHaveBeenCalledWith(
                expect.objectContaining({
                    hotel_id: mockHotelId,
                    tutor_name: "John Doe",
                })
            );
            expect(result).toEqual(mockData);
        });

        it("throws an error if supabase returns an error", async () => {
            const mockError = new Error("Supabase error");
            (supabase.from as jest.Mock).mockReturnValue({
                insert: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                maybeSingle: jest.fn().mockResolvedValue({ data: null, error: mockError }),
            });

            const invalidInput: ReservationInput = {
                hotelId: "",
                checkInDate: "",
                checkOutDate: "",
                petCount: 0,
                tutorName: "",
                tutorWhatsapp: "",
            };

            await expect(createReservation(invalidInput)).rejects.toThrow("Supabase error");
        });
    });

    describe("fetchReservations", () => {
        it("fetches reservations with filters", async () => {
            const mockFilter = {
                hotelId: mockHotelId,
                startDate: "2023-12-01",
                statuses: ["confirmed" as ReservationStatus],
            };

            const mockData = [{ id: mockReservationId, hotel_id: mockHotelId }];

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockOrder = jest.fn().mockReturnThis();
            const mockIn = jest.fn().mockReturnThis();
            const mockGte = jest.fn().mockReturnThis();

            const mockQuery = {
                select: mockSelect,
                eq: mockEq,
                order: mockOrder,
                in: mockIn,
                gte: mockGte,
                then: jest.fn().mockImplementation((callback) => callback({ data: mockData, error: null })),
            };

            (supabase.from as jest.Mock).mockReturnValue(mockQuery);

            const result = await fetchReservations(mockFilter);

            expect(supabase.from).toHaveBeenCalledWith("hotel_reservations");
            expect(mockEq).toHaveBeenCalledWith("hotel_id", mockHotelId);
            expect(mockIn).toHaveBeenCalledWith("status", ["confirmed"]);
            expect(mockGte).toHaveBeenCalledWith("check_out_date", "2023-12-01");
            expect(result).toEqual(mockData);
        });
    });

    describe("updateReservationStatus", () => {
        it("updates status and creates an event", async () => {
            const mockParams = {
                id: mockReservationId,
                status: "confirmed" as ReservationStatus,
                actorName: "Admin",
            };

            const mockReservation = { id: mockReservationId, hotel_id: mockHotelId };

            // Mock for updateReservation (internal call)
            const mockUpdate = jest.fn().mockReturnThis();
            const mockEqUpdate = jest.fn().mockReturnThis();
            const mockSelectUpdate = jest.fn().mockReturnThis();
            const mockMaybeSingleUpdate = jest.fn().mockResolvedValue({ data: mockReservation, error: null });

            // Mock for event insert
            const mockInsertEvent = jest.fn().mockReturnThis();
            const mockSelectEvent = jest.fn().mockReturnThis();

            (supabase.from as jest.Mock).mockImplementation((table) => {
                if (table === "hotel_reservations") {
                    return {
                        update: mockUpdate,
                        eq: mockEqUpdate,
                        select: mockSelectUpdate,
                        maybeSingle: mockMaybeSingleUpdate,
                    };
                }
                if (table === "hotel_reservation_events") {
                    return {
                        insert: mockInsertEvent,
                    };
                }
            });

            const result = await updateReservationStatus(mockParams);

            expect(mockUpdate).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: "confirmed",
                    last_status_actor: "Admin",
                })
            );
            expect(mockInsertEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    reservation_id: mockReservationId,
                    status: "confirmed",
                })
            );
            expect(result).toEqual(mockReservation);
        });
    });

    describe("updateReservationStay", () => {
        it("validates transition and updates stay status", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
            };

            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "not_arrived",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockUpdatedReservation = {
                ...mockCurrentReservation,
                stay_status: "checked_in",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockUpdate = jest.fn().mockReturnThis();

            // First call for fetch, second for update result
            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null })
                .mockResolvedValueOnce({ data: mockUpdatedReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
                update: mockUpdate,
            });

            const result = await updateReservationStay(mockParams);

            // Verify fetch
            expect(mockSelect).toHaveBeenCalledWith("id, stay_status, hotel_id, check_in_date");
            expect(mockEq).toHaveBeenCalledWith("id", mockReservationId);

            // Verify update
            expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
                stay_status: "checked_in",
            }));
            expect(result).toEqual(mockUpdatedReservation);
        });

        it("throws error on invalid transition", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
            };

            // Current is already checked_out, so cannot check in again
            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "checked_out",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
            });

            await expect(updateReservationStay(mockParams)).rejects.toThrow(/Transição inválida/);
        });

        it("throws error if reservation not found", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: null, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
            });

            await expect(updateReservationStay(mockParams)).rejects.toThrow("Reserva não encontrada.");
        });

        it("persists check_in_signature_status='collected' when signature was provided", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
                checkInSignatureStatus: "collected",
            };

            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "not_arrived",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockUpdatedReservation = {
                ...mockCurrentReservation,
                stay_status: "checked_in",
                check_in_signature_status: "collected",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockUpdate = jest.fn().mockReturnThis();

            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null })
                .mockResolvedValueOnce({ data: mockUpdatedReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
                update: mockUpdate,
            });

            const result = await updateReservationStay(mockParams);

            expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
                stay_status: "checked_in",
                check_in_signature_status: "collected",
            }));
            expect(result).toEqual(mockUpdatedReservation);
        });

        it("persists check_in_signature_status='skipped' when no signature was provided", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
                checkInSignatureStatus: "skipped",
            };

            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "not_arrived",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockUpdatedReservation = {
                ...mockCurrentReservation,
                stay_status: "checked_in",
                check_in_signature_status: "skipped",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockUpdate = jest.fn().mockReturnThis();

            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null })
                .mockResolvedValueOnce({ data: mockUpdatedReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
                update: mockUpdate,
            });

            const result = await updateReservationStay(mockParams);

            expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
                stay_status: "checked_in",
                check_in_signature_status: "skipped",
            }));
            expect(result).toEqual(mockUpdatedReservation);
        });

        it("defaults check_in_signature_status to 'skipped' for checked_in when not provided", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_in" as const,
            };

            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "not_arrived",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockUpdatedReservation = {
                ...mockCurrentReservation,
                stay_status: "checked_in",
                check_in_signature_status: "skipped",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockUpdate = jest.fn().mockReturnThis();

            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null })
                .mockResolvedValueOnce({ data: mockUpdatedReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
                update: mockUpdate,
            });

            await updateReservationStay(mockParams);

            expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
                stay_status: "checked_in",
                check_in_signature_status: "skipped",
            }));
        });

        it("omits check_in_signature_status for non-check-in updates when not provided", async () => {
            const mockParams = {
                id: mockReservationId,
                stayStatus: "checked_out" as const,
            };

            const mockCurrentReservation = {
                id: mockReservationId,
                stay_status: "checked_in",
                hotel_id: mockHotelId,
                check_in_date: "2023-12-01",
            };

            const mockUpdatedReservation = {
                ...mockCurrentReservation,
                stay_status: "checked_out",
            };

            const mockSelect = jest.fn().mockReturnThis();
            const mockEq = jest.fn().mockReturnThis();
            const mockUpdate = jest.fn().mockReturnThis();

            const mockMaybeSingle = jest.fn()
                .mockResolvedValueOnce({ data: mockCurrentReservation, error: null })
                .mockResolvedValueOnce({ data: mockUpdatedReservation, error: null });

            (supabase.from as jest.Mock).mockReturnValue({
                select: mockSelect,
                eq: mockEq,
                maybeSingle: mockMaybeSingle,
                update: mockUpdate,
            });

            await updateReservationStay(mockParams);

            expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
                stay_status: "checked_out",
            }));

            const updateCall = mockUpdate.mock.calls[0][0];
            expect(updateCall).not.toHaveProperty("check_in_signature_status");
        });
    });
});
