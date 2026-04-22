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
jest.mock("@/hooks/use-toast", () => ({
    useToast: () => ({ toast: jest.fn() }),
}));
jest.mock("@/lib/supabase/hotels");
jest.mock("@/lib/supabase/reservations");
jest.mock("@/lib/supabase/wings");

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
    ReservationListSection: ({ items, isLoading }: { items: Array<{ reservation?: { id: string; tutor_name: string }; groupId?: string }>; isLoading: boolean }) => (
        <div data-testid="list-section">
            {isLoading ? "Carregando..." : items.map((item, i) => (
                <div key={item.reservation?.id || item.groupId || i}>
                    {item.reservation?.tutor_name || "Grupo"}
                </div>
            ))}
        </div>
    ),
}));
jest.mock("../reservations/ReservationDetailsDrawer", () => ({
    ReservationDetailsDrawer: () => <div data-testid="details-drawer" />,
}));
jest.mock("../reservations/ReservationWindowSelector", () => ({
    ReservationWindowSelector: () => <div data-testid="window-selector" />,
}));
jest.mock("../reservations/StatusChangeDialog", () => ({
    StatusChangeDialog: () => <div data-testid="status-dialog" />,
}));
jest.mock("../reservations/StayActionDialog", () => ({
    StayActionDialog: () => <div data-testid="stay-dialog" />,
}));
jest.mock("../reservations/ReservationWingDialog", () => ({
    ReservationWingDialog: () => <div data-testid="wing-dialog" />,
}));
jest.mock("../reservations/ReservationDatesDialog", () => ({
    ReservationDatesDialog: () => <div data-testid="dates-dialog" />,
}));
jest.mock("../reservations/ReservationPetsDialog", () => ({
    ReservationPetsDialog: () => <div data-testid="pets-dialog" />,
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
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import { fetchReservations } from "@/lib/supabase/reservations";
import { fetchWingsByHotel } from "@/lib/supabase/wings";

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
