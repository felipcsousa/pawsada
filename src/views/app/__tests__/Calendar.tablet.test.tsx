/**
 * Tablet-width calendar tests.
 *
 * This file isolates the useIsBelowLg=true mock so we can verify
 * that selecting a day on tablet-width viewports (768–1023px) opens
 * the agenda Drawer instead of showing nothing.
 */
import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// ── Mocks (must come before component imports) ──────────────────────
jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1", email: "test@example.com" } }),
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,     // >= 768px → not "mobile"
  useIsBelowLg: () => true,     // < 1024px → tablet range
}));

jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showCustom: jest.fn(),
}));

jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn().mockResolvedValue({
    id: "hotel-1",
    owner_id: "user-1",
    name: "Hotel Teste",
  }),
}));

jest.mock("@/domains/reservations/repositories/reservations", () => ({
  fetchReservations: jest.fn().mockResolvedValue([
    {
      id: "res-1",
      status: "confirmed",
      stay_status: "not_arrived",
      check_in_date: "2026-03-10",
      check_out_date: "2026-03-15",
      tutor_name: "John Doe",
      pet_count: 2,
      wing_id: "wing-1",
      hotel_id: "hotel-1",
    },
  ]),
}));

jest.mock("@/domains/wings", () => ({
  ...jest.requireActual("@/domains/wings"),
  fetchWingsByHotel: jest.fn().mockResolvedValue([
    { id: "wing-1", name: "Ala A", hotel_id: "hotel-1" },
  ]),
}));

jest.mock("@/domains/reservations/actions", () => ({
  updateReservationStatusAction: jest.fn(),
  updateReservationStayAction: jest.fn(),
}));

jest.mock("../calendar/components/CalendarMonthGrid", () => ({
  CalendarMonthGrid: ({ onSelectDate }: any) => (
    <div data-testid="month-grid">
      <button data-testid="select-date-btn" onClick={() => onSelectDate("2026-03-15")}>
        Select Date
      </button>
    </div>
  ),
}));

jest.mock("../calendar/components/CalendarDayAgenda", () => ({
  CalendarDayAgenda: ({
    selectedDateIso,
    openMobile,
    onOpenMobileChange,
    reservations,
    onQuickAction,
    onOpenDetails,
    forceDrawer,
  }: any) => (
    <div data-testid="day-agenda">
      <div data-testid="selected-date">{selectedDateIso}</div>
      <div data-testid="mobile-open">{openMobile ? "open" : "closed"}</div>
      <div data-testid="force-drawer">{forceDrawer ? "true" : "false"}</div>
      <div data-testid="reservations-count">{reservations.length}</div>
    </div>
  ),
}));

jest.mock("../reservations/StatusChangeDialog", () => ({
  StatusChangeDialog: () => null,
}));
jest.mock("../reservations/StayActionDialog", () => ({
  StayActionDialog: () => null,
}));
jest.mock("../reservations/ReservationDetailsDrawer", () => ({
  ReservationDetailsDrawer: () => null,
}));

jest.mock("lucide-react", () => ({
  ChevronLeft: () => <div />,
  ChevronRight: () => <div />,
  CalendarDays: () => <div />,
  Filter: () => <div />,
}));

jest.mock("@/components/ui/select", () => ({
  Select: ({ children }: any) => <div>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));

jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: () => <div data-testid="skeleton" />,
}));

// ── Import after mocks ─────────────────────────────────────────────
import CalendarPage from "../calendar/CalendarPage";

describe("CalendarPage – Tablet width (isBelowLg=true)", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.clear();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("passes forceDrawer=true to CalendarDayAgenda when below lg", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
    });

    // The parent CalendarPage renders with forceDrawer when isBelowLg is true
    expect(screen.getByTestId("force-drawer")).toHaveTextContent("true");
  });

  it("opens drawer when a day is selected at tablet width", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    // Initially the drawer is closed
    expect(screen.getByTestId("mobile-open")).toHaveTextContent("closed");

    // Click a date
    const selectDateBtn = screen.getByTestId("select-date-btn");
    await act(async () => {
      selectDateBtn.click();
    });

    // The drawer should open because isBelowLg=true triggers setOpenMobileAgenda(true)
    await waitFor(() => {
      expect(screen.getByTestId("mobile-open")).toHaveTextContent("open");
    });

    // Agenda should show the selected date
    expect(screen.getByTestId("selected-date")).toHaveTextContent("2026-03-15");
  });

  it("renders agenda component even before a day is clicked", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
    });

    // Agenda exists on page immediately (just closed)
    expect(screen.getByTestId("selected-date")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-open")).toHaveTextContent("closed");
  });
});
