import { renderHook, act } from "@testing-library/react";
import { useOnboardingAutosave } from "../useOnboardingAutosave";
import { useAuth } from "../useAuth";
import { useOnboardingStore } from "../useOnboardingStore";
import { fetchHotelByOwner, saveHotelDraft } from "@/domains/hotels";

// Mocks
jest.mock("../useAuth");
jest.mock("../useOnboardingStore");
jest.mock("@/domains/hotels", () => ({
    ...jest.requireActual("@/domains/hotels"),
    fetchHotelByOwner: jest.fn(),
    saveHotelDraft: jest.fn(),
}));

describe("useOnboardingAutosave", () => {
    const mockUser = { id: "user-123" };
    const mockSetHotelMeta = jest.fn();
    const mockSetLastSaveStatus = jest.fn();

    const baseStoreData = {
        step1Data: {
            hotelName: "Hotel Test",
            address: { cep: "12345-678", street: "Street", number: "1", neighborhood: "N", city: "C", state: "S" },
            whatsapp: "11999999999",
            email: "test@example.com",
        },
        step2Data: null,
        step3Data: null,
        hotelId: null,
        slug: null,
        originalSlug: null,
        ownerId: "user-123",
        setHotelMeta: mockSetHotelMeta,
        setLastSaveStatus: mockSetLastSaveStatus,
    };

    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
        (useOnboardingStore as jest.Mock).mockReturnValue(baseStoreData);
        (fetchHotelByOwner as jest.Mock).mockResolvedValue(null);
        (saveHotelDraft as jest.Mock).mockResolvedValue({ id: "hotel-1", slug: "hotel-test" });

        // Mock requestIdleCallback
        (window as unknown as { requestIdleCallback: jest.Mock }).requestIdleCallback = jest.fn((cb) => setTimeout(cb, 1));
        (window as unknown as { cancelIdleCallback: jest.Mock }).cancelIdleCallback = jest.fn((id) => clearTimeout(id));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("schedules and executes save when minimum data is present", async () => {
        renderHook(() => useOnboardingAutosave());

        // Advance timers beyond the 2s/4s threshold
        act(() => {
            jest.advanceTimersByTime(5000);
        });

        await waitForNextTick();

        expect(saveHotelDraft).toHaveBeenCalledWith(expect.objectContaining({
            ownerId: "user-123",
            step1: expect.objectContaining({ hotelName: "Hotel Test" }),
        }));
        expect(mockSetHotelMeta).toHaveBeenCalled();
        expect(mockSetLastSaveStatus).toHaveBeenCalled();
    });

    it("preserves published state when autosaving an already published hotel", async () => {
        (fetchHotelByOwner as jest.Mock).mockResolvedValue({
            id: "hotel-1",
            is_published: true,
            accent_color: "#123456",
        });

        renderHook(() => useOnboardingAutosave());

        act(() => {
            jest.advanceTimersByTime(5000);
        });

        await waitForNextTick();

        expect(saveHotelDraft).toHaveBeenCalledWith(expect.objectContaining({
            ownerId: "user-123",
            isPublished: true,
            accentColor: "#123456",
        }));
    });

    it("does not save if minimum data is missing", () => {
        (useOnboardingStore as jest.Mock).mockReturnValue({
            ...baseStoreData,
            step1Data: { hotelName: "" }, // Missing data
        });

        renderHook(() => useOnboardingAutosave());

        act(() => {
            jest.runAllTimers();
        });

        expect(saveHotelDraft).not.toHaveBeenCalled();
    });

    it("does not save if ownerId does not match user.id", () => {
        (useOnboardingStore as jest.Mock).mockReturnValue({
            ...baseStoreData,
            ownerId: "other-user",
        });

        renderHook(() => useOnboardingAutosave());

        act(() => {
            jest.runAllTimers();
        });

        expect(saveHotelDraft).not.toHaveBeenCalled();
    });

    it("uses navigator.sendBeacon on pagehide", () => {
        const sendBeaconMock = jest.fn();
        (navigator as unknown as { sendBeacon: jest.Mock }).sendBeacon = sendBeaconMock;

        renderHook(() => useOnboardingAutosave());

        // Simulate pagehide
        const event = new Event("pagehide");
        window.dispatchEvent(event);

        expect(sendBeaconMock).toHaveBeenCalledWith("/api/onboarding-autosave", expect.any(Blob));
    });
});

async function waitForNextTick() {
    await act(async () => {
        await new Promise((resolve) => resolve(null));
    });
}
