import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// Mocks MUST be before component imports
jest.mock("@/integrations/supabase/serverClient", () => ({
    createClient: jest.fn(() => ({
        from: jest.fn(() => ({
            select: jest.fn(() => ({
                eq: jest.fn(() => ({
                    single: jest.fn(() => Promise.resolve({ data: null, error: null })),
                })),
            })),
        })),
    })),
}));
jest.mock("@/integrations/supabase/client", () => ({
    supabase: {
        auth: {
            onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
            getSession: jest.fn(() => Promise.resolve({ data: { session: null }, error: null })),
        },
        from: jest.fn(() => ({
            select: jest.fn(() => ({
                eq: jest.fn(() => ({
                    single: jest.fn(() => Promise.resolve({ data: null, error: null })),
                })),
            })),
        })),
    },
}));
jest.mock("@/integrations/supabase/serviceRoleClient", () => ({
    supabaseAdmin: {
        from: jest.fn(() => ({
            select: jest.fn(() => ({
                eq: jest.fn(() => ({
                    single: jest.fn(() => Promise.resolve({ data: null, error: null })),
                })),
            })),
        })),
    },
}));
jest.mock("@/hooks/useAuth");
jest.mock("@/hooks/useReservationWindow", () => ({
    useReservationWindow: () => ({
        startIso: "2024-01-01",
        endIso: "2024-03-01",
        setWindow: jest.fn(),
    }),
}));
jest.mock("@/lib/feedback", () => ({
    showSuccess: jest.fn(),
    showError: jest.fn(),
    showCustom: jest.fn(),
}));
jest.mock("@/domains/hotels", () => ({
    ...jest.requireActual("@/domains/hotels"),
    fetchHotelByOwner: jest.fn(),
}));
jest.mock("@/domains/reservations/repositories/reservations");
jest.mock("@/domains/wings", () => ({
    ...jest.requireActual("@/domains/wings"),
    fetchWingsByHotel: jest.fn(),
}));

// Mock availability window to return deterministic dates for cache-key assertions
jest.mock("@/domains/reservations/services/availabilityWindow", () => ({
    getAvailabilityWindow: jest.fn(() => ({
        startIso: "2024-01-01",
        endIso: "2024-03-01",
    })),
}));

// Mock capacity engine helpers (called in useMemo, safe with empty wings)
jest.mock("@/domains/reservations/services/capacityEngine", () => ({
    createCapacityContext: jest.fn(() => ({})),
    buildWingCalendar: jest.fn(() => []),
}));

// Mock server actions used by wing/dates/pets dynamic imports
jest.mock("@/../app/(app)/(protected)/reservations/actions", () => ({
    updateReservationWing: jest.fn(),
    updateReservationDates: jest.fn(),
    updateReservationPets: jest.fn(),
    validateCheckoutExtensionAction: jest.fn().mockResolvedValue({ valid: true }),
}));

jest.mock("../reservations/ReservationKpiSection", () => ({
    ReservationKpiSection: () => <div data-testid="kpi-section" />,
}));
jest.mock("../reservations/ReservationFilterSection", () => ({
    ReservationFilterSection: ({ onFilterChange, onSearchChange }: { onFilterChange: (v: string) => void; onSearchChange: (v: string) => void }) => (
        <div data-testid="filter-section">
            <button onClick={() => onFilterChange("confirmed")}>Confirmadas</button>
            <button onClick={() => onSearchChange("John")}>Buscar John</button>
        </div>
    ),
}));
jest.mock("../reservations/ReservationListSection", () => ({
    ReservationListSection: ({ items, isLoading, onOpenDetails }: any) => (
        <div data-testid="list-section">
            {isLoading ? "Carregando..." : items.map((item: any, i: number) => (
                <div key={item.reservation?.id || item.groupId || i} data-testid={`list-item-${item.reservation?.id || i}`}>
                    <span>{item.reservation?.tutor_name || "Grupo"}</span>
                    {item.reservation && (
                        <button data-testid={`open-details-${item.reservation.id}`} onClick={() => onOpenDetails?.(item.reservation)}>
                            Open Details
                        </button>
                    )}
                </div>
            ))}
        </div>
    ),
}));

// Handler captors for mutation-triggering dialogs
let detailsOnActionSelect: ((reservation: any, action: any) => void) | null = null;
let detailsOnStayActionSelect: ((reservation: any, action: any) => void) | null = null;
let detailsOnEditWing: ((reservation: any) => void) | null = null;
let statusOnConfirm: ((note?: string | null) => void) | null = null;
let stayOnConfirm: ((payload: any) => void) | null = null;
let wingOnConfirm: ((payload: any) => void) | null = null;
let newResOnCreated: (() => void) | null = null;

jest.mock("../reservations/ReservationDetailsDrawer", () => ({
    ReservationDetailsDrawer: ({ reservation, onActionSelect, onStayActionSelect, onEditWing, onClose }: any) => {
        if (!reservation) return null;
        detailsOnActionSelect = onActionSelect;
        detailsOnStayActionSelect = onStayActionSelect;
        detailsOnEditWing = onEditWing;
        return (
            <div data-testid="details-drawer">
                <button data-testid="trigger-status-action" onClick={() => onActionSelect?.(reservation, { target: "confirmed", label: "Confirmar" })}>
                    Trigger Status
                </button>
                <button data-testid="trigger-stay-action" onClick={() => onStayActionSelect?.(reservation, "check_in")}>
                    Trigger Stay
                </button>
                <button data-testid="trigger-wing-edit" onClick={() => onEditWing?.(reservation)}>
                    Edit Wing
                </button>
                <button data-testid="close-details" onClick={onClose}>Close</button>
            </div>
        );
    },
}));
jest.mock("../reservations/ReservationWindowSelector", () => ({
    ReservationWindowSelector: () => <div data-testid="window-selector" />,
}));
jest.mock("../reservations/StatusChangeDialog", () => ({
    StatusChangeDialog: ({ pendingAction, onClose, onConfirm, isSubmitting }: any) => {
        if (!pendingAction) return null;
        statusOnConfirm = onConfirm;
        return (
            <div data-testid="status-dialog">
                <button data-testid="confirm-status" onClick={() => onConfirm()} disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Confirm Status"}
                </button>
                <button data-testid="close-status" onClick={onClose}>Cancel</button>
            </div>
        );
    },
}));
jest.mock("../reservations/StayActionDialog", () => ({
    StayActionDialog: ({ pendingAction, onClose, onConfirm, isSubmitting }: any) => {
        if (!pendingAction) return null;
        stayOnConfirm = onConfirm;
        return (
            <div data-testid="stay-dialog">
                <button data-testid="confirm-stay" onClick={() => onConfirm({ action: "check_in", timestampIso: "2024-01-01T10:00:00Z", note: null })} disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Confirm Stay"}
                </button>
                <button data-testid="close-stay" onClick={onClose}>Cancel</button>
            </div>
        );
    },
}));
jest.mock("../reservations/ReservationWingDialog", () => ({
    ReservationWingDialog: ({ reservation, onClose, onConfirm, isSubmitting }: any) => {
        if (!reservation) return null;
        wingOnConfirm = onConfirm;
        return (
            <div data-testid="wing-dialog">
                <button data-testid="confirm-wing" onClick={() => onConfirm({ reservationId: reservation.id, newWingId: "wing-2", recalculatePrice: true })} disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Confirm Wing"}
                </button>
                <button data-testid="close-wing" onClick={onClose}>Cancel</button>
            </div>
        );
    },
}));
jest.mock("../reservations/ReservationDatesDialog", () => ({
    ReservationDatesDialog: () => <div data-testid="dates-dialog" />,
}));
jest.mock("../reservations/ReservationPetsDialog", () => ({
    ReservationPetsDialog: () => <div data-testid="pets-dialog" />,
}));
jest.mock("../today/NewReservationDrawer", () => ({
    NewReservationDrawer: ({ open, onCreated, onOpenChange }: any) => {
        if (!open) return null;
        newResOnCreated = onCreated;
        return (
            <div data-testid="new-reservation-drawer">
                <button data-testid="trigger-created" onClick={onCreated}>
                    Created
                </button>
            </div>
        );
    },
}));

// Mock Lucide icons for any other components that might use them
jest.mock("lucide-react", () => ({
    ClipboardList: () => <div data-testid="icon-clipboard" />,
    Plus: () => <div data-testid="icon-plus" />,
    Clock3: () => <div data-testid="icon-clock3" />,
    MessageSquare: () => <div data-testid="icon-message" />,
    CheckCircle2: () => <div data-testid="icon-check2" />,
}));

import ReservationsPage from "../reservations/ReservationsPage";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner } from "@/domains/hotels";
import { fetchReservations } from "@/domains/reservations/repositories/reservations";
import { fetchWingsByHotel } from "@/domains/wings";
import { reservationKeys } from "@/domains/reservations/queryKeys";
import { updateReservationStatus, updateReservationStay } from "@/domains/reservations/repositories/reservations";
import { updateReservationWing } from "@/../app/(app)/(protected)/reservations/actions";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: false,
        },
    },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe("ReservationsPage", () => {
    const mockUser = { id: "user-1", email: "test@example.com" };
    const mockHotel = { id: "hotel-1", owner_id: "user-1", name: "Hotel Teste" };
    const mockReservations = [
        {
            id: "res-1",
            status: "pending_owner_confirmation",
            check_in_date: "2023-12-01",
            check_out_date: "2023-12-02",
            tutor_name: "John Doe",
            pet_count: 1,
        },
    ];

    beforeEach(() => {
        jest.clearAllMocks();
        (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
        (fetchHotelByOwner as jest.Mock).mockResolvedValue(mockHotel);
        (fetchWingsByHotel as jest.Mock).mockResolvedValue([]);
        (fetchReservations as jest.Mock).mockResolvedValue(mockReservations);
        queryClient.clear();
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("renders page header and loading state", async () => {
        render(<ReservationsPage />, { wrapper });

        await act(async () => {
            jest.runAllTimers();
        });

        expect(screen.getByText((content, element) => {
            return element?.textContent?.trim() === "Gestão de Reservas";
        })).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /Reservas/i })).toBeInTheDocument();
    });

    it("displays reservations list after loading", async () => {
        render(<ReservationsPage />, { wrapper });

        await act(async () => {
            jest.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });
    });

    it("filters reservations by status", async () => {
        render(<ReservationsPage />, { wrapper });

        await act(async () => {
            jest.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });

        const confirmedFilter = screen.getByRole("button", { name: /Confirmadas/i });
        await act(async () => {
            confirmedFilter.click();
        });

        // After filtering for 'confirmed', John Doe (pending) should disappear
        await waitFor(() => {
            expect(screen.queryByText(/John Doe/i)).toBeNull();
        });
    });

    it("filters reservations by search term (debounced)", async () => {
        render(<ReservationsPage />, { wrapper });

        await act(async () => {
            jest.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });

        const searchButton = screen.getByRole("button", { name: /Buscar John/i });

        await act(async () => {
            searchButton.click();
            jest.advanceTimersByTime(300);
        });

        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });
    });

    it("renders accessible 'Nova reserva' buttons for both mobile and desktop", async () => {
        render(<ReservationsPage />, { wrapper });

        await act(async () => {
            jest.runAllTimers();
        });

        const newReservationButtons = screen.getAllByRole("button", { name: /Nova reserva/i });
        // Should find 2: one desktop (text) and one mobile (aria-label)
        expect(newReservationButtons).toHaveLength(2);
    });
});

// ─── Mutation cache-invalidation regression tests ──────────────────────
//
// These tests verify that each mutation in ReservationsPage invalidates the
// correct query keys using the reservationKeys factory (not literal arrays).
// They follow the same spy-on-invalidateQueries pattern used in
// TodayDashboard.stayMutation.test.tsx and Calendar.test.tsx.

describe("ReservationsPage – mutation cache invalidation", () => {
    const mockUser = { id: "user-1", email: "test@example.com" };
    const mockHotel = { id: "hotel-1", owner_id: "user-1", name: "Hotel Teste" };

    const mockReservation = {
        id: "res-1",
        hotel_id: "hotel-1",
        wing_id: "wing-1",
        allocation_group_id: null,
        status: "pending_owner_confirmation",
        stay_status: "not_arrived",
        check_in_date: "2024-01-10",
        check_out_date: "2024-01-15",
        tutor_name: "John Doe",
        pet_count: 1,
        pet_details: [],
        tutor_id: "tutor-1",
    };

    let queryClient: QueryClient;
    let invalidateSpy: jest.SpyInstance;

    beforeEach(() => {
        jest.clearAllMocks();
        jest.clearAllMocks();
        detailsOnActionSelect = null;
        detailsOnStayActionSelect = null;
        detailsOnEditWing = null;
        statusOnConfirm = null;
        stayOnConfirm = null;
        wingOnConfirm = null;
        newResOnCreated = null;

        queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false } },
        });
        invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");

        (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
        (fetchHotelByOwner as jest.Mock).mockResolvedValue(mockHotel);
        (fetchWingsByHotel as jest.Mock).mockResolvedValue([]);
        (fetchReservations as jest.Mock).mockResolvedValue([mockReservation]);

        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
        invalidateSpy.mockRestore();
    });

    function testWrapper({ children }: { children: React.ReactNode }) {
        return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    }

    /** Helper: render, wait for data, open details drawer on res-1 */
    async function renderAndOpenDetails() {
        render(<ReservationsPage />, { wrapper: testWrapper });

        // Wait for data to load
        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });

        // Open details drawer for the reservation
        const openDetailsBtn = screen.getByTestId("open-details-res-1");
        await act(async () => {
            openDetailsBtn.click();
        });

        await waitFor(() => {
            expect(screen.getByTestId("details-drawer")).toBeInTheDocument();
        });
    }

    // ── statusMutation ──────────────────────────────────────────────────

    it("invalidates expected keys after status mutation succeeds", async () => {
        (updateReservationStatus as jest.Mock).mockResolvedValue({ id: "res-1", status: "confirmed" });

        await renderAndOpenDetails();

        // Trigger status action via details drawer
        const triggerStatusBtn = screen.getByTestId("trigger-status-action");
        await act(async () => { triggerStatusBtn.click(); });

        // StatusChangeDialog should now be visible
        await waitFor(() => {
            expect(screen.getByTestId("status-dialog")).toBeInTheDocument();
        });

        // Confirm the status change
        const confirmBtn = screen.getByTestId("confirm-status");
        await act(async () => { confirmBtn.click(); });

        // Wait for mutation to complete and verify invalidations
        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: reservationKeys.byHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
            });
        });

        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.availabilityByHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayReservations(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayActivity(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.eventsById("res-1"),
        });
    });

    // ── stayMutation ────────────────────────────────────────────────────

    it("invalidates expected keys after stay mutation succeeds", async () => {
        (updateReservationStay as jest.Mock).mockResolvedValue({ id: "res-1", stay_status: "checked_in" });

        await renderAndOpenDetails();

        // Trigger stay action via details drawer
        const triggerStayBtn = screen.getByTestId("trigger-stay-action");
        await act(async () => { triggerStayBtn.click(); });

        // StayActionDialog should now be visible
        await waitFor(() => {
            expect(screen.getByTestId("stay-dialog")).toBeInTheDocument();
        });

        // Confirm the stay action
        const confirmBtn = screen.getByTestId("confirm-stay");
        await act(async () => { confirmBtn.click(); });

        // Wait for mutation to complete and verify invalidations
        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: reservationKeys.byHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
            });
        });

        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.availabilityByHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayReservations(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayActivity(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.eventsById("res-1"),
        });
    });

    // ── wingMutation (one details-mutation path) ────────────────────────

    it("invalidates expected keys after wing mutation succeeds", async () => {
        const updatedReservation = { ...mockReservation, wing_id: "wing-2" };
        (updateReservationWing as jest.Mock).mockResolvedValue(updatedReservation);

        await renderAndOpenDetails();

        // Trigger wing edit via details drawer
        const triggerWingBtn = screen.getByTestId("trigger-wing-edit");
        await act(async () => { triggerWingBtn.click(); });

        // ReservationWingDialog should now be visible
        await waitFor(() => {
            expect(screen.getByTestId("wing-dialog")).toBeInTheDocument();
        });

        // Confirm the wing change
        const confirmBtn = screen.getByTestId("confirm-wing");
        await act(async () => { confirmBtn.click(); });

        // Wait for mutation to complete and verify invalidations
        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: reservationKeys.byHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
            });
        });

        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.availabilityByHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayReservations(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.allTodayActivity(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.eventsById("res-1"),
        });
    });

    // ── handleReservationCreated ────────────────────────────────────────

    it("invalidates expected keys after reservation-created callback", async () => {
        render(<ReservationsPage />, { wrapper: testWrapper });

        // Wait for data to load
        await waitFor(() => {
            expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
        });

        // Open the new reservation drawer via desktop button
        const newResButtons = screen.getAllByRole("button", { name: /Nova reserva/i });
        await act(async () => { newResButtons[0].click(); });

        // NewReservationDrawer should now be visible
        await waitFor(() => {
            expect(screen.getByTestId("new-reservation-drawer")).toBeInTheDocument();
        });

        // Trigger the onCreated callback
        const createdBtn = screen.getByTestId("trigger-created");
        await act(async () => { createdBtn.click(); });

        // Verify invalidations for the reservation-created flow
        await waitFor(() => {
            expect(invalidateSpy).toHaveBeenCalledWith({
                queryKey: reservationKeys.byHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
            });
        });

        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: reservationKeys.availabilityByHotelAndWindow("hotel-1", "2024-01-01", "2024-03-01"),
        });
    });
});
