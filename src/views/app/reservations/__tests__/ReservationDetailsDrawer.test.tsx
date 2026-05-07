import { render, screen } from "@testing-library/react";
import { ReservationDetailsDrawer } from "../ReservationDetailsDrawer";
import type { ReservationRecord } from "@/domains/reservations";

// Mock react-query
const mockData: unknown[] = [];
jest.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: mockData, isLoading: false }),
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));

// Mock use-mobile – mutable so tests can toggle mobile/desktop
let mockIsMobile = false;
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile,
}));

// Mock use-toast
jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showWarning: jest.fn(),
  showInfo: jest.fn(),
  showQuickSuccess: jest.fn(),
  showCustom: jest.fn(),
}));

// Mock subcomponents that make network calls
jest.mock("../ReservationStatusTimeline", () => ({
  ReservationStatusTimeline: () => <div data-testid="timeline" />,
}));

jest.mock("../ReservationActionCard", () => ({
  ReservationActionCard: () => <div data-testid="action-card" />,
}));

jest.mock("../QuickMessagesCard", () => ({
  QuickMessagesCard: () => <div data-testid="quick-messages" />,
}));

// Mock fetchReservationEvents to avoid real calls
jest.mock("@/domains/reservations", () => ({
  ...jest.requireActual("@/domains/reservations"),
  fetchReservationEvents: jest.fn().mockResolvedValue([]),
}));

// Mock logReservationMessageSent
jest.mock("@/../app/(app)/(protected)/reservations/actions", () => ({
  logReservationMessageSent: jest.fn(),
}));

// Suppress React act warnings from JSDOM
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

function makeReservation(overrides: Partial<ReservationRecord> = {}): ReservationRecord {
  return {
    id: "res-1",
    hotel_id: "hotel-1",
    wing_id: null,
    allocation_group_id: null,
    status: "confirmed",
    source: "public_form",
    stay_status: "checked_in",
    check_in_date: "2026-04-20",
    check_out_date: "2026-04-22",
    check_in_window_start: null,
    check_in_window_end: null,
    check_out_window_start: null,
    check_out_window_end: null,
    pet_count: 1,
    pet_details: [],
    nightly_rate: 100,
    total_amount: 200,
    final_total_amount: null,
    tutor_name: "Tutor Test",
    tutor_whatsapp: "11999999999",
    tutor_email: null,
    tutor_id: null,
    notes: null,
    hold_expires_at: null,
    created_at: "2026-04-19T00:00:00Z",
    updated_at: "2026-04-20T12:00:00Z",
    last_status_changed_at: "2026-04-19T00:00:00Z",
    last_status_actor: null,
    last_status_note: null,
    checked_in_by: "user-1",
    checked_out_by: null,
    actual_check_in_at: "2026-04-20T14:00:00Z",
    actual_check_out_at: null,
    check_in_note: null,
    check_out_note: null,
    no_show_note: null,
    currency: "BRL",
    absent_pet_count: 0,
    alert_triggered: false,
    price_adjustment_reason: null,
    ...overrides,
  } as ReservationRecord;
}

const defaultProps = {
  reservation: null as ReservationRecord | null,
  wing: undefined,
  hotel: null,
  onClose: jest.fn(),
  onActionSelect: jest.fn(),
  onStayActionSelect: jest.fn(),
  onEditWing: jest.fn(),
  onEditDates: jest.fn(),
  onEditPets: jest.fn(),
  isUpdating: false,
  isStayUpdating: false,
  isEditingDetails: false,
};

describe("ReservationDetailsDrawer – signature status display", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows 'Coletada' when check_in_signature_status is 'collected'", () => {
    const reservation = makeReservation({
      check_in_signature_status: "collected",
    });

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    expect(screen.getByText("Assinatura do responsável")).toBeInTheDocument();
    expect(screen.getByText("Coletada")).toBeInTheDocument();
  });

  it("shows 'Não coletada' when check_in_signature_status is 'skipped'", () => {
    const reservation = makeReservation({
      check_in_signature_status: "skipped",
    });

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    expect(screen.getByText("Assinatura do responsável")).toBeInTheDocument();
    expect(screen.getByText("Não coletada")).toBeInTheDocument();
  });

  it("shows 'Sem registro' when checked-in but check_in_signature_status is null (historical)", () => {
    const reservation = makeReservation({
      check_in_signature_status: null,
    });

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    expect(screen.getByText("Assinatura do responsável")).toBeInTheDocument();
    expect(screen.getByText("Sem registro")).toBeInTheDocument();
  });

  it("does not show signature status section when not checked in", () => {
    const reservation = makeReservation({
      stay_status: "not_arrived",
      actual_check_in_at: null,
      checked_in_by: null,
      check_in_signature_status: null,
    });

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    expect(screen.queryByText("Assinatura do responsável")).not.toBeInTheDocument();
  });
});

describe("ReservationDetailsDrawer – accessible title", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    mockIsMobile = false;
  });

  it("renders a semantic SheetTitle on desktop", () => {
    mockIsMobile = false;
    const reservation = makeReservation();

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    const dialogContent = screen.getByRole("dialog", { hidden: true });
    expect(dialogContent).toHaveAttribute("aria-labelledby");
    expect(screen.getByText("Detalhes do pedido")).toBeInTheDocument();
  });

  it("renders a semantic DrawerTitle on mobile", () => {
    mockIsMobile = true;
    const reservation = makeReservation();

    render(<ReservationDetailsDrawer {...defaultProps} reservation={reservation} />);

    const dialogContent = screen.getByRole("dialog", { hidden: true });
    expect(dialogContent).toHaveAttribute("aria-labelledby");
    expect(screen.getByText("Detalhes do pedido")).toBeInTheDocument();
  });
});
