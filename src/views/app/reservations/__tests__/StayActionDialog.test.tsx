import { render, screen, fireEvent } from "@testing-library/react";
import { StayActionDialog } from "../StayActionDialog";
import type { ReservationRecord } from "../types";
import { PendingStayAction } from "../types";

// Mock resize observer
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

const mockReservation = {
  id: "1",
  check_in_date: "2023-10-10",
  check_out_date: "2023-10-15",
  tutor_name: "John Doe",
  pet_count: 1,
  actual_check_in_at: null,
  actual_check_out_at: null,
  status: "confirmed",
} as unknown as ReservationRecord;

const mockOnClose = jest.fn();
const mockOnConfirm = jest.fn();

describe("StayActionDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows validation error when check-in time is more than 24h from expected date", () => {
    const pendingAction: PendingStayAction = {
      reservation: mockReservation,
      action: "check_in",
      groupReservations: [],
    };

    render(
      <StayActionDialog
        pendingAction={pendingAction}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        isSubmitting={false}
      />
    );

    // Expected check-in is 2023-10-10T12:00:00
    // We want to test > 24h deviation.
    // 24h after is 2023-10-11T12:00:00.
    // Let's set it to 2023-10-11T13:00:00 (25 hours later).

    const dateInput = screen.getByLabelText("Data e hora");
    fireEvent.change(dateInput, { target: { value: "2023-10-11T13:00" } });

    // With the bug (48h limit), this should NOT show an error.
    // With the fix (24h limit), this SHOULD show an error.
    // The error message is: "A data/hora deve ser próxima da data esperada de check-in"

    const errorMessage = screen.queryByText(/A data\/hora deve ser próxima da data esperada de check-in/i);

    // We assert that it is in the document because we want to enforce the 24h rule.
    // This assertion will fail if the code is using 48h limit.
    expect(errorMessage).toBeInTheDocument();
  });

  it("does not show validation error when check-in time is within 24h range", () => {
     const pendingAction: PendingStayAction = {
      reservation: mockReservation,
      action: "check_in",
      groupReservations: [],
    };

    render(
      <StayActionDialog
        pendingAction={pendingAction}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        isSubmitting={false}
      />
    );

    // 2023-10-11T11:00 is 23h after. Should be fine.
    const dateInput = screen.getByLabelText("Data e hora");
    fireEvent.change(dateInput, { target: { value: "2023-10-11T11:00" } });

    const errorMessage = screen.queryByText(/A data\/hora deve ser próxima da data esperada de check-in/i);
    expect(errorMessage).not.toBeInTheDocument();
  });
});
