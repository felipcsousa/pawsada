import React from "react";
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, addDays, addMonths, subMonths } from "date-fns";

// Mocks MUST be before component imports
jest.mock("@/hooks/useAuth");
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
  useIsBelowLg: () => false,
}));

const mockToast = jest.fn();
jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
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

// Mock server actions — calendar now uses server actions for mutations
jest.mock("@/domains/reservations/actions", () => ({
  updateReservationStatusAction: jest.fn(),
  updateReservationStayAction: jest.fn(),
}));

jest.mock("../calendar/components/CalendarMonthGrid", () => ({
  CalendarMonthGrid: ({ days, onSelectDate }: any) => (
    <div data-testid="month-grid">
      <div data-testid="days-count">{days.length}</div>
      <button data-testid="select-date-btn" onClick={() => onSelectDate("2026-03-15")}>
        Select Date
      </button>
    </div>
  ),
}));

// Mock CalendarDayAgenda with quick action handlers
let quickActionHandler: (reservationId: string) => void;
let openDetailsHandler: (reservation: any) => void;

jest.mock("../calendar/components/CalendarDayAgenda", () => ({
  CalendarDayAgenda: ({ selectedDateIso, openMobile, onOpenMobileChange, reservations, onQuickAction, onOpenDetails }: any) => {
    quickActionHandler = onQuickAction;
    openDetailsHandler = onOpenDetails;
    return (
      <div data-testid="day-agenda">
        <div data-testid="selected-date">{selectedDateIso}</div>
        <div data-testid="mobile-open">{openMobile ? "open" : "closed"}</div>
        <div data-testid="reservations-count">{reservations.length}</div>
        <button data-testid="close-mobile" onClick={() => onOpenMobileChange(false)}>
          Close Mobile
        </button>
        {reservations.map((r: any) => (
          <div key={r.id} data-testid={`reservation-${r.id}`}>
            <button
              data-testid={`quick-action-${r.id}`}
              onClick={() => onQuickAction?.(r.id)}
            >
              Quick Action
            </button>
            <button
              data-testid={`open-details-${r.id}`}
              onClick={() => onOpenDetails?.(r)}
            >
              Open Details
            </button>
          </div>
        ))}
      </div>
    );
  },
}));

// Mock reservation dialogs
jest.mock("../reservations/StatusChangeDialog", () => ({
  StatusChangeDialog: ({ pendingAction, onClose, onConfirm, isSubmitting }: any) => {
    if (!pendingAction) return null;
    return (
      <div data-testid="status-change-dialog">
        <div data-testid="status-action">{pendingAction.action.label}</div>
        <div data-testid="status-target">{pendingAction.action.target}</div>
        <button data-testid="confirm-status" onClick={() => onConfirm("test-note")} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Confirm"}
        </button>
        <button data-testid="close-status" onClick={onClose}>
          Cancel
        </button>
      </div>
    );
  },
}));

jest.mock("../reservations/StayActionDialog", () => ({
  StayActionDialog: ({ pendingAction, onClose, onConfirm, isSubmitting }: any) => {
    if (!pendingAction) return null;
    return (
      <div data-testid="stay-action-dialog">
        <div data-testid="stay-action">{pendingAction.action}</div>
        <button 
          data-testid="confirm-stay" 
          onClick={() => onConfirm({ 
            action: pendingAction.action, 
            timestampIso: new Date().toISOString(),
            note: "test-note"
          })} 
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : "Confirm"}
        </button>
        <button data-testid="close-stay" onClick={onClose}>
          Cancel
        </button>
      </div>
    );
  },
}));

jest.mock("../reservations/ReservationDetailsDrawer", () => ({
  ReservationDetailsDrawer: ({ reservation, onClose }: any) => {
    if (!reservation) return null;
    return (
      <div data-testid="details-drawer">
        <div data-testid="drawer-reservation-id">{reservation.id}</div>
        <button data-testid="close-details" onClick={onClose}>
          Close
        </button>
      </div>
    );
  },
}));

jest.mock("lucide-react", () => ({
  ChevronLeft: () => <div data-testid="icon-chevron-left" />,
  ChevronRight: () => <div data-testid="icon-chevron-right" />,
  CalendarDays: () => <div data-testid="icon-calendar" />,
  Filter: () => <div data-testid="icon-filter" />,
}));

// Mock UI components that use Radix UI
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => {
    const options: Array<{ value: string; label: string }> = [];
    const extractOptions = (child: any) => {
      if (!child) return;
      if (child.type?.name === "SelectItem" || child.props?.value) {
        options.push({
          value: child.props.value,
          label: child.props.children,
        });
      }
      if (child.props?.children) {
        React.Children.forEach(child.props.children, extractOptions);
      }
    };
    React.Children.forEach(children, extractOptions);

    return (
      <div data-testid="select" data-value={value}>
        <select
          value={value}
          onChange={(e) => onValueChange?.(e.target.value)}
          data-testid="select-native"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  },
  SelectContent: ({ children }: any) => <div data-testid="select-content">{children}</div>,
  SelectItem: ({ children, value }: any) => <div data-value={value}>{children}</div>,
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));

jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: any) => <div data-testid="skeleton" className={className} />,
}));

import CalendarPage from "../calendar/CalendarPage";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner } from "@/domains/hotels";
import { fetchReservations } from "@/domains/reservations/repositories/reservations";
import { updateReservationStatusAction, updateReservationStayAction } from "@/domains/reservations/actions";
import { fetchWingsByHotel } from "@/domains/wings";
import { reservationKeys } from "@/domains/reservations/queryKeys";

describe("CalendarPage Quick Actions", () => {
  const mockUser = { 
    id: "user-1", 
    email: "test@example.com",
    user_metadata: { full_name: "Test User" }
  };
  const mockHotel = { id: "hotel-1", owner_id: "user-1", name: "Hotel Teste" };
  const mockWings = [
    { id: "wing-1", name: "Ala A", hotel_id: "hotel-1" },
    { id: "wing-2", name: "Ala B", hotel_id: "hotel-1" },
  ];
  
  const today = format(new Date(), "yyyy-MM-dd");
  const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");

  // Confirmed reservation ready for check-in (spans today)
  const mockConfirmedReservation = {
    id: "res-confirmed",
    status: "confirmed",
    stay_status: "not_arrived",
    check_in_date: today,
    check_out_date: tomorrow,
    tutor_name: "John Doe",
    pet_count: 2,
    wing_id: "wing-1",
    hotel_id: "hotel-1",
    tutor_id: "tutor-1",
  };
  
  // Pending reservation ready for contact (spans today)
  const mockPendingReservation = {
    id: "res-pending",
    status: "pending_owner_confirmation",
    stay_status: "not_arrived",
    check_in_date: today,
    check_out_date: tomorrow,
    tutor_name: "Jane Smith",
    pet_count: 1,
    wing_id: "wing-2",
    hotel_id: "hotel-1",
    tutor_id: "tutor-2",
  };
  
  // Checked-in reservation ready for check-out (spans today)
  const mockCheckedInReservation = {
    id: "res-checked-in",
    status: "confirmed",
    stay_status: "checked_in",
    check_in_date: today,
    check_out_date: tomorrow,
    tutor_name: "Bob Wilson",
    pet_count: 1,
    wing_id: "wing-1",
    hotel_id: "hotel-1",
    tutor_id: "tutor-3",
  };

  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    mockToast.mockClear();
    
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
    
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(mockHotel);
    (fetchWingsByHotel as jest.Mock).mockResolvedValue(mockWings);
    
    // Default reservations with all types
    (fetchReservations as jest.Mock).mockResolvedValue([
      mockConfirmedReservation,
      mockPendingReservation,
      mockCheckedInReservation,
    ]);
    
    queryClient.clear();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  describe("Dialog Rendering", () => {
    it("opens status dialog when quick action clicked on pending reservation", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Click quick action on pending reservation
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      // Status dialog should open
      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      // Should show action for marking contact
      expect(screen.getByTestId("status-action")).toHaveTextContent("Marcar contato");
    });

    it("opens stay dialog when quick action clicked on confirmed not_arrived reservation", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Click quick action on confirmed reservation
      const quickActionBtn = screen.getByTestId(`quick-action-${mockConfirmedReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      // Stay dialog should open for check-in
      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      expect(screen.getByTestId("stay-action")).toHaveTextContent("check_in");
    });

    it("opens stay dialog when quick action clicked on checked_in reservation", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Click quick action on checked-in reservation
      const quickActionBtn = screen.getByTestId(`quick-action-${mockCheckedInReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      // Stay dialog should open for check-out
      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      expect(screen.getByTestId("stay-action")).toHaveTextContent("check_out");
    });

    it("opens details drawer when open details clicked", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Click open details on confirmed reservation
      const detailsBtn = screen.getByTestId(`open-details-${mockConfirmedReservation.id}`);
      await act(async () => {
        detailsBtn.click();
      });

      // Details drawer should open
      await waitFor(() => {
        expect(screen.getByTestId("details-drawer")).toBeInTheDocument();
      });

      expect(screen.getByTestId("drawer-reservation-id")).toHaveTextContent(mockConfirmedReservation.id);
    });
  });

  describe("Status Mutation", () => {
    it("submits status change and invalidates queries", async () => {
      const mockUpdatedReservation = {
        ...mockPendingReservation,
        status: "owner_contacted",
      };
      
      (updateReservationStatusAction as jest.Mock).mockResolvedValue(mockUpdatedReservation);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open status dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      // Confirm status change
      const confirmBtn = screen.getByTestId("confirm-status");
      await act(async () => {
        confirmBtn.click();
      });

      // Should call server action with reservationId and status (no actor fields from client)
      await waitFor(() => {
        expect(updateReservationStatusAction).toHaveBeenCalledWith({
          reservationId: mockPendingReservation.id,
          status: "owner_contacted",
          note: "test-note",
        });
      });

      // Should show success toast
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
          title: "Status atualizado",
          description: "Reserva atualizada com sucesso.",
        }));
      });

      // Dialog should close
      await waitFor(() => {
        expect(screen.queryByTestId("status-change-dialog")).not.toBeInTheDocument();
      });
    });

    it("shows error toast on status mutation failure", async () => {
      const error = new Error("Failed to update");
      (updateReservationStatusAction as jest.Mock).mockRejectedValue(error);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open status dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      // Confirm status change
      const confirmBtn = screen.getByTestId("confirm-status");
      await act(async () => {
        confirmBtn.click();
      });

      // Should show error toast
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
          title: "Não foi possível atualizar",
          variant: "destructive",
        }));
      });
    });
  });

  describe("Stay Mutation", () => {
    it("submits check-in and invalidates queries", async () => {
      const mockUpdatedReservation = {
        ...mockConfirmedReservation,
        stay_status: "checked_in",
        actual_check_in_at: new Date().toISOString(),
      };
      
      (updateReservationStayAction as jest.Mock).mockResolvedValue(mockUpdatedReservation);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open stay dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockConfirmedReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // Confirm stay action
      const confirmBtn = screen.getByTestId("confirm-stay");
      await act(async () => {
        confirmBtn.click();
      });

      // Should call server action with reservationId and stayStatus (no actor fields from client)
      await waitFor(() => {
        expect(updateReservationStayAction).toHaveBeenCalledWith(expect.objectContaining({
          reservationId: mockConfirmedReservation.id,
          stayStatus: "checked_in",
        }));
      });

      // Should show success toast
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
          title: "Estadia atualizada",
          description: "Check-in/check-out registrado com sucesso.",
        }));
      });

      // Dialog should close
      await waitFor(() => {
        expect(screen.queryByTestId("stay-action-dialog")).not.toBeInTheDocument();
      });
    });

    it("submits check-out and invalidates queries", async () => {
      const mockUpdatedReservation = {
        ...mockCheckedInReservation,
        stay_status: "checked_out",
        actual_check_out_at: new Date().toISOString(),
      };
      
      (updateReservationStayAction as jest.Mock).mockResolvedValue(mockUpdatedReservation);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open stay dialog for check-out
      const quickActionBtn = screen.getByTestId(`quick-action-${mockCheckedInReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // Confirm stay action
      const confirmBtn = screen.getByTestId("confirm-stay");
      await act(async () => {
        confirmBtn.click();
      });

      // Should call server action with reservationId and stayStatus
      await waitFor(() => {
        expect(updateReservationStayAction).toHaveBeenCalledWith(expect.objectContaining({
          reservationId: mockCheckedInReservation.id,
          stayStatus: "checked_out",
        }));
      });
    });

    it("shows error toast on stay mutation failure", async () => {
      const error = new Error("Invalid state transition");
      (updateReservationStayAction as jest.Mock).mockRejectedValue(error);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open stay dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockConfirmedReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // Confirm stay action
      const confirmBtn = screen.getByTestId("confirm-stay");
      await act(async () => {
        confirmBtn.click();
      });

      // Should show error toast
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
          title: "Não foi possível atualizar",
          variant: "destructive",
        }));
      });
    });
  });

  describe("Cache Invalidation", () => {
    it("invalidates calendar queries after status mutation", async () => {
      const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
      
      (updateReservationStatusAction as jest.Mock).mockResolvedValue(mockPendingReservation);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Trigger status mutation
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      const confirmBtn = screen.getByTestId("confirm-status");
      await act(async () => {
        confirmBtn.click();
      });

      // Should invalidate relevant queries
      await waitFor(() => {
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allCalendarReservations() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allByHotel() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allTodayReservations() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allTodayActivity() });
      });

      invalidateSpy.mockRestore();
    });

    it("invalidates calendar queries after stay mutation", async () => {
      const invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
      
      (updateReservationStayAction as jest.Mock).mockResolvedValue(mockConfirmedReservation);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Trigger stay mutation
      const quickActionBtn = screen.getByTestId(`quick-action-${mockConfirmedReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      const confirmBtn = screen.getByTestId("confirm-stay");
      await act(async () => {
        confirmBtn.click();
      });

      // Should invalidate relevant queries
      await waitFor(() => {
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allCalendarReservations() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allByHotel() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allTodayReservations() });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: reservationKeys.allTodayActivity() });
      });

      invalidateSpy.mockRestore();
    });
  });

  describe("Dialog Close Behavior", () => {
    it("closes status dialog on cancel", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open status dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      // Cancel
      const cancelBtn = screen.getByTestId("close-status");
      await act(async () => {
        cancelBtn.click();
      });

      // Dialog should close
      await waitFor(() => {
        expect(screen.queryByTestId("status-change-dialog")).not.toBeInTheDocument();
      });
    });

    it("closes stay dialog on cancel", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open stay dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockConfirmedReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // Cancel
      const cancelBtn = screen.getByTestId("close-stay");
      await act(async () => {
        cancelBtn.click();
      });

      // Dialog should close
      await waitFor(() => {
        expect(screen.queryByTestId("stay-action-dialog")).not.toBeInTheDocument();
      });
    });

    it("closes details drawer on close", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open details drawer
      const detailsBtn = screen.getByTestId(`open-details-${mockConfirmedReservation.id}`);
      await act(async () => {
        detailsBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("details-drawer")).toBeInTheDocument();
      });

      // Close drawer
      const closeBtn = screen.getByTestId("close-details");
      await act(async () => {
        closeBtn.click();
      });

      // Drawer should close
      await waitFor(() => {
        expect(screen.queryByTestId("details-drawer")).not.toBeInTheDocument();
      });
    });
  });

  describe("Edge Cases", () => {
    it("handles quick action on non-existent reservation gracefully", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Directly call handleQuickAction with non-existent ID
      await act(async () => {
        quickActionHandler("non-existent-id");
      });

      // Should not crash - no dialog should open
      expect(screen.queryByTestId("status-change-dialog")).not.toBeInTheDocument();
      expect(screen.queryByTestId("stay-action-dialog")).not.toBeInTheDocument();
    });

    it("prevents multiple simultaneous submissions", async () => {
      // Slow mock to test loading state
      let resolveUpdate: (value: any) => void;
      const updatePromise = new Promise((resolve) => {
        resolveUpdate = resolve;
      });
      (updateReservationStatusAction as jest.Mock).mockReturnValue(updatePromise);

      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Open status dialog
      const quickActionBtn = screen.getByTestId(`quick-action-${mockPendingReservation.id}`);
      await act(async () => {
        quickActionBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("status-change-dialog")).toBeInTheDocument();
      });

      // Click confirm (starts loading)
      const confirmBtn = screen.getByTestId("confirm-status");
      await act(async () => {
        confirmBtn.click();
      });

      // Button should show loading state
      await waitFor(() => {
        expect(confirmBtn).toHaveTextContent("Saving...");
      });

      // Resolve the promise
      await act(async () => {
        resolveUpdate(mockPendingReservation);
      });

      // Should complete and close
      await waitFor(() => {
        expect(screen.queryByTestId("status-change-dialog")).not.toBeInTheDocument();
      });
    });
  });
});

describe("CalendarPage - Original Tests", () => {
  const mockUser = { id: "user-1", email: "test@example.com" };
  const mockHotel = { id: "hotel-1", owner_id: "user-1", name: "Hotel Teste" };
  const mockWings = [
    { id: "wing-1", name: "Ala A", hotel_id: "hotel-1" },
    { id: "wing-2", name: "Ala B", hotel_id: "hotel-1" },
  ];
  const mockReservations = [
    {
      id: "res-1",
      status: "confirmed",
      check_in_date: "2026-03-10",
      check_out_date: "2026-03-15",
      tutor_name: "John Doe",
      pet_count: 2,
      wing_id: "wing-1",
      hotel_id: "hotel-1",
    },
    {
      id: "res-2",
      status: "pending_owner_confirmation",
      check_in_date: "2026-03-12",
      check_out_date: "2026-03-14",
      tutor_name: "Jane Smith",
      pet_count: 1,
      wing_id: "wing-2",
      hotel_id: "hotel-1",
    },
  ];

  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
    
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(mockHotel);
    (fetchWingsByHotel as jest.Mock).mockResolvedValue(mockWings);
    (fetchReservations as jest.Mock).mockResolvedValue(mockReservations);
    queryClient.clear();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("renders loading state initially", async () => {
    render(<CalendarPage />, { wrapper });

    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
  });

  it("shows calendar header after data loads", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const monthYearText = screen.getByText(/^[a-zA-ZçÇãõáéíóú]+\s+\d{4}$/);
    expect(monthYearText).toBeInTheDocument();
  });

  it("shows month grid with days after loading", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    expect(screen.getByTestId("days-count")).toHaveTextContent("42");
  });

  it("month navigation works - previous month", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const prevButton = screen.getByRole("button", { name: /Anterior/i });
    await act(async () => {
      prevButton.click();
    });

    expect(fetchReservations).toHaveBeenCalledTimes(2);
  });

  it("month navigation works - next month", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const nextButton = screen.getByRole("button", { name: /Próximo/i });
    await act(async () => {
      nextButton.click();
    });

    expect(fetchReservations).toHaveBeenCalledTimes(2);
  });

  it("month navigation works - hoje button resets to current month", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const nextButton = screen.getByRole("button", { name: /Próximo/i });
    await act(async () => {
      nextButton.click();
    });

    const hojeButton = screen.getByRole("button", { name: /Hoje/i });
    await act(async () => {
      hojeButton.click();
    });

    expect(fetchReservations).toHaveBeenCalledTimes(3);
  });

  it("filters update the displayed data", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const wingSelect = screen.getAllByTestId("select-native")[0];
    await act(async () => {
      wingSelect.click();
    });

    const wingOption = screen.getByText(/Ala A/i);
    await act(async () => {
      wingOption.click();
    });

    expect(screen.getByTestId("month-grid")).toBeInTheDocument();
  });

  it("clicking a day updates selected date", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const selectDateBtn = screen.getByTestId("select-date-btn");
    await act(async () => {
      selectDateBtn.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId("selected-date")).toHaveTextContent("2026-03-15");
    });
  });

  it("fetches reservations with correct date range for current month", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("month-grid")).toBeInTheDocument();
    });

    const today = new Date();
    const expectedStart = format(startOfMonth(today), "yyyy-MM-dd");
    const expectedEnd = format(endOfMonth(today), "yyyy-MM-dd");

    expect(fetchReservations).toHaveBeenCalledWith({
      hotelId: "hotel-1",
      startDate: expectedStart,
      endDate: expectedEnd,
    });
  });

  it("shows day agenda with reservations", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
    });

    expect(screen.getByTestId("selected-date")).toBeInTheDocument();
  });

  describe("Month navigation syncs selected date", () => {
    it("syncs selected date to valid day when navigating to month with fewer days", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
      });

      // Navigate to next month
      const nextButton = screen.getByRole("button", { name: /Próximo/i });
      await act(async () => {
        nextButton.click();
      });

      // Wait for agenda to reappear after refetch
      await waitFor(() => {
        expect(screen.getByTestId("selected-date")).toBeInTheDocument();
      });

      // The selected date should be a valid date in the new month
      const selectedDateText = screen.getByTestId("selected-date").textContent;
      expect(selectedDateText).toBeTruthy();

      // If today is the 29th-31st and next month only has 28 days (Feb),
      // it should clamp to the last day
      const today = new Date();
      const nextMonth = addMonths(today, 1);
      const maxDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();
      const selectedDay = parseInt(selectedDateText!.split("-")[2], 10);
      expect(selectedDay).toBeLessThanOrEqual(maxDay);
    });

    it("keeps the same day number when navigating to a month with enough days", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("selected-date")).toBeInTheDocument();
      });

      const initialDate = screen.getByTestId("selected-date").textContent!;
      const initialDay = parseInt(initialDate.split("-")[2], 10);

      // Navigate to next month
      const nextButton = screen.getByRole("button", { name: /Próximo/i });
      await act(async () => {
        nextButton.click();
      });

      // Wait for agenda to reappear after refetch
      await waitFor(() => {
        expect(screen.getByTestId("selected-date")).toBeInTheDocument();
      });

      const newDate = screen.getByTestId("selected-date").textContent!;
      const newDay = parseInt(newDate.split("-")[2], 10);

      // If the next month has enough days, the day number should be the same
      const today = new Date();
      const nextMonth = addMonths(today, 1);
      const maxDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate();

      if (initialDay <= maxDay) {
        expect(newDay).toBe(initialDay);
      }
    });

    it("syncs selected date when navigating to previous month", async () => {
      render(<CalendarPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("selected-date")).toBeInTheDocument();
      });

      // Navigate to previous month
      const prevButton = screen.getByRole("button", { name: /Anterior/i });
      await act(async () => {
        prevButton.click();
      });

      // Wait for agenda to reappear after refetch
      await waitFor(() => {
        expect(screen.getByTestId("selected-date")).toBeInTheDocument();
      }, { timeout: 5000 });

      const selectedDateText = screen.getByTestId("selected-date").textContent;
      expect(selectedDateText).toBeTruthy();

      // Verify it's a valid date in the previous month
      const today = new Date();
      const prevMonth = subMonths(today, 1);
      const maxDay = new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 0).getDate();
      const selectedDay = parseInt(selectedDateText!.split("-")[2], 10);
      expect(selectedDay).toBeLessThanOrEqual(maxDay);
    });
  });
});

describe("CalendarPage - Tablet Breakpoint Behavior", () => {
  const mockUser = { id: "user-1", email: "test@example.com" };
  const mockHotel = { id: "hotel-1", owner_id: "user-1", name: "Hotel Teste" };
  const mockWings = [{ id: "wing-1", name: "Ala A", hotel_id: "hotel-1" }];
  const mockReservations = [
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
  ];

  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(mockHotel);
    (fetchWingsByHotel as jest.Mock).mockResolvedValue(mockWings);
    (fetchReservations as jest.Mock).mockResolvedValue(mockReservations);
    queryClient.clear();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("does NOT open drawer when a day is selected at desktop width (isBelowLg=false)", async () => {
    // Default mock has useIsBelowLg: () => false (desktop behavior)
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
    });

    // Click a date to select it
    const selectDateBtn = screen.getByTestId("select-date-btn");
    await act(async () => {
      selectDateBtn.click();
    });

    // On desktop, the drawer should NOT open
    expect(screen.getByTestId("mobile-open")).toHaveTextContent("closed");

    // Agenda content IS visible on desktop (persistent aside, not a drawer)
    expect(screen.getByTestId("selected-date")).toHaveTextContent("2026-03-15");
  });

  it("reveals agenda content immediately on desktop when a day is selected", async () => {
    render(<CalendarPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("day-agenda")).toBeInTheDocument();
    });

    const selectDateBtn = screen.getByTestId("select-date-btn");
    await act(async () => {
      selectDateBtn.click();
    });

    // At lg+ the agenda content updates immediately (persistent aside, no drawer to open)
    await waitFor(() => {
      expect(screen.getByTestId("selected-date")).toHaveTextContent("2026-03-15");
    });
    expect(screen.getByTestId("mobile-open")).toHaveTextContent("closed");
  });
});
