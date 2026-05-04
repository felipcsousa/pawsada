import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// --- Mocks (must be before component import) ---

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

const mockToast = jest.fn();
jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

jest.mock("@/hooks/useOnboardingStatus", () => ({
  useOnboardingStatus: () => ({
    hotel: null,
    hasDraft: false,
    hasPublishedHotel: true,
    loading: false,
    tasks: [],
    readyToPublish: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock("@/contexts/OnboardingExperienceContext", () => ({
  useOnboardingExperience: () => ({
    openOnboardingModal: jest.fn(),
  }),
}));

jest.mock("@/hooks/useOnboardingStore", () => ({
  useOnboardingStore: () => jest.fn(),
}));

jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn().mockResolvedValue({ id: "hotel-1", name: "Test Hotel" }),
}));

jest.mock("@/domains/wings", () => ({
  ...jest.requireActual("@/domains/wings"),
  fetchWingsByHotel: jest.fn().mockResolvedValue([]),
}));

jest.mock("@/domains/reservations", () => {
  const actual = jest.requireActual("@/domains/reservations");
  const testReservations = [
    {
      id: "res-1",
      hotel_id: "hotel-1",
      wing_id: "wing-1",
      allocation_group_id: null,
      status: "confirmed",
      source: "internal",
      stay_status: "not_arrived",
      check_in_date: "2025-01-10",
      check_out_date: "2025-01-11",
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      pet_count: 1,
      absent_pet_count: 0,
      pet_details: [{ name: "Pet" }],
      nightly_rate: null,
      total_amount: 100,
      final_total_amount: null,
      price_adjustment_reason: null,
      currency: "BRL",
      tutor_name: "Tutor res-1",
      tutor_whatsapp: "11999999999",
      tutor_email: null,
      notes: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      hold_expires_at: null,
      alert_triggered: false,
      created_at: "2025-01-09T10:00:00Z",
      updated_at: "2025-01-09T10:00:00Z",
      last_status_note: null,
      last_status_actor: null,
      last_status_changed_at: null,
      tutor_id: null,
    },
    {
      id: "res-2",
      hotel_id: "hotel-1",
      wing_id: "wing-1",
      allocation_group_id: null,
      status: "confirmed",
      source: "internal",
      stay_status: "not_arrived",
      check_in_date: "2025-01-10",
      check_out_date: "2025-01-11",
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      pet_count: 1,
      absent_pet_count: 0,
      pet_details: [{ name: "Pet" }],
      nightly_rate: null,
      total_amount: 100,
      final_total_amount: null,
      price_adjustment_reason: null,
      currency: "BRL",
      tutor_name: "Tutor res-2",
      tutor_whatsapp: "11999999999",
      tutor_email: null,
      notes: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      hold_expires_at: null,
      alert_triggered: false,
      created_at: "2025-01-09T10:00:00Z",
      updated_at: "2025-01-09T10:00:00Z",
      last_status_note: null,
      last_status_actor: null,
      last_status_changed_at: null,
      tutor_id: null,
    },
    {
      id: "res-3",
      hotel_id: "hotel-1",
      wing_id: "wing-1",
      allocation_group_id: null,
      status: "confirmed",
      source: "internal",
      stay_status: "not_arrived",
      check_in_date: "2025-01-10",
      check_out_date: "2025-01-11",
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      pet_count: 1,
      absent_pet_count: 0,
      pet_details: [{ name: "Pet" }],
      nightly_rate: null,
      total_amount: 100,
      final_total_amount: null,
      price_adjustment_reason: null,
      currency: "BRL",
      tutor_name: "Tutor res-3",
      tutor_whatsapp: "11999999999",
      tutor_email: null,
      notes: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      hold_expires_at: null,
      alert_triggered: false,
      created_at: "2025-01-09T10:00:00Z",
      updated_at: "2025-01-09T10:00:00Z",
      last_status_note: null,
      last_status_actor: null,
      last_status_changed_at: null,
      tutor_id: null,
    },
  ];

  return {
    ...actual,
    fetchReservations: jest.fn().mockResolvedValue(testReservations),
    fetchHotelActivity: jest.fn().mockResolvedValue([]),
    updateReservationStay: jest.fn(),
    batchUpdateStays: jest.fn(async (items: any[]) => {
      // Simulate the real batch behavior using the mocked updateReservationStay
      const mockUpdate = jest.requireMock("@/domains/reservations").updateReservationStay as jest.Mock;
      const updates: any[] = [];
      for (const item of items) {
        const updated = await mockUpdate(item);
        if (updated) updates.push(updated);
      }
      return updates;
    }),
    buildWingCalendar: jest.fn().mockReturnValue([]),
    createCapacityContext: jest.fn().mockReturnValue({}),
    getAvailabilityWindow: jest.fn().mockReturnValue({
      startIso: "2025-01-06",
      endIso: "2025-01-20",
    }),
    invalidateReservationQueries: jest.fn((_qc: any, targets: any[]) => {
      targets.forEach(({ queryKey }: any) => { _qc.invalidateQueries({ queryKey }); });
    }),
    todayBaseTargets: jest.fn((p: any) => [
      { queryKey: actual.reservationKeys.todayReservations(p.hotelId, p.reservationRangeStart, p.reservationRangeEnd) },
      { queryKey: actual.reservationKeys.allByHotel() },
      { queryKey: actual.reservationKeys.todayActivity(p.hotelId, p.activitySince) },
    ]),
    todayStayTargets: jest.fn((p: any) => [
      { queryKey: actual.reservationKeys.todayReservations(p.hotelId, p.reservationRangeStart, p.reservationRangeEnd) },
      { queryKey: actual.reservationKeys.allByHotel() },
      { queryKey: actual.reservationKeys.todayActivity(p.hotelId, p.activitySince) },
      ...p.updatedReservationIds.filter(Boolean).map((id: string) => ({ queryKey: actual.reservationKeys.eventsById(id) })),
    ]),
    ReservationRecord: undefined as any,
    WingAvailabilityPayload: undefined as any,
  };
});

jest.mock("@/domains/platform/analytics", () => ({
  __esModule: true,
  Analytics: {
    track: jest.fn(),
  },
}));

// Mock child components to avoid deep rendering
jest.mock("../dashboard/DashboardHeader", () => ({
  DashboardHeader: () => <div data-testid="dashboard-header" />,
}));
jest.mock("../dashboard/StatsHero", () => ({
  StatsHero: ({ onNewBooking, onQuickCheckin }: { onNewBooking: () => void; onQuickCheckin: () => void }) => (
    <div data-testid="stats-hero">
      <button data-testid="new-booking-btn" onClick={onNewBooking}>
        Nova Reserva
      </button>
      <button data-testid="quick-checkin-btn" onClick={onQuickCheckin}>
        Quick Check-in
      </button>
    </div>
  ),
}));
jest.mock("../dashboard/KpiGrid", () => ({
  KpiGrid: () => <div data-testid="kpi-grid" />,
}));
jest.mock("../dashboard/TimelineCarousel", () => ({
  TimelineCarousel: () => <div data-testid="timeline-carousel" />,
}));
jest.mock("../dashboard/ActivityFeed", () => ({
  ActivityFeed: () => <div data-testid="activity-feed" />,
}));
jest.mock("../dashboard/OccupancyChart", () => ({
  OccupancyChart: () => <div data-testid="occupancy-chart" />,
}));

// Capture onConfirm from StayActionDialog
let stayDialogOnConfirm: ((payload: any) => void) | null = null;
jest.mock("../reservations/StayActionDialog", () => ({
  StayActionDialog: ({ onConfirm }: { onConfirm: (payload: any) => void }) => {
    stayDialogOnConfirm = onConfirm;
    return <div data-testid="stay-action-dialog" />;
  },
}));

jest.mock("../today/QuickCheckinDialog", () => ({
  QuickCheckinDialog: ({
    open,
    onSelectReservation,
    reservations,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectReservation: (reservation: any, groupReservations?: any[]) => void;
    reservations: any[];
    wings: any[];
    isLoading: boolean;
  }) => {
    if (!open) return null;
    return (
      <div data-testid="quick-checkin-dialog">
        {reservations.map((r: any) => (
          <button
            key={r.id}
            data-testid={`select-reservation-${r.id}`}
            onClick={() => onSelectReservation(r, reservations.length > 1 ? reservations : undefined)}
          >
            Select {r.tutor_name}
          </button>
        ))}
      </div>
    );
  },
}));

jest.mock("../today/NewReservationDrawer", () => ({
  NewReservationDrawer: ({ open }: { open: boolean }) => open ? <div data-testid="new-reservation-drawer" /> : null,
}));

jest.mock("../today/utils", () => ({
  buildActivityFeedItems: jest.fn().mockReturnValue([]),
  buildWeeklyOccupancyChartData: jest.fn().mockReturnValue([]),
  getActivitySinceIso: jest.fn().mockReturnValue("2025-01-10T00:00:00Z"),
  getWeekRangeForToday: jest.fn().mockReturnValue({
    startIso: "2025-01-06",
    endIso: "2025-01-12",
  }),
}));

// Import factory for test assertions
import { reservationKeys } from "@/domains/reservations/queryKeys";

// Import the component after mocks
import TodayPage from "../today/TodayPage";

// Get typed reference to the mocked function
const { updateReservationStay: mockUpdateReservationStay } =
  jest.requireMock("@/domains/reservations") as {
    updateReservationStay: jest.Mock;
  };

describe("TodayDashboard – stayMutation partial failure", () => {
  let queryClient: QueryClient;
  let invalidateSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-10T12:00:00Z"));

    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    invalidateSpy = jest.spyOn(queryClient, "invalidateQueries");
  });

  afterEach(() => {
    jest.useRealTimers();
    invalidateSpy.mockRestore();
    mockUpdateReservationStay.mockReset();
    mockToast.mockClear();
    stayDialogOnConfirm = null;
  });

  it("opens the new reservation drawer from the revenue card action", async () => {
    render(<TodayPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
    });

    await act(async () => {
      screen.getByTestId("new-booking-btn").click();
    });

    expect(screen.getByTestId("new-reservation-drawer")).toBeInTheDocument();
  });

  it("opens the quick check-in dialog from the revenue card action", async () => {
    render(<TodayPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
    });

    await act(async () => {
      screen.getByTestId("quick-checkin-btn").click();
    });

    expect(screen.getByTestId("quick-checkin-dialog")).toBeInTheDocument();
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  /**
   * Exercises the check-in flow by:
   * 1. Rendering the dashboard
   * 2. Opening the quick check-in dialog
   * 3. Selecting a reservation (with group)
   * 4. Confirming the stay action dialog
   */
  async function triggerCheckinMutation() {
    render(<TodayPage />, { wrapper });

    // Wait for the component to settle
    await waitFor(() => {
      expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
    });

    // Open quick check-in dialog
    const quickCheckinBtn = screen.getByTestId("quick-checkin-btn");
    await act(async () => {
      quickCheckinBtn.click();
    });

    // Select a reservation (this triggers handleQuickCheckinSelection → sets pendingStayAction)
    const selectBtn = screen.getByTestId("select-reservation-res-2");
    await act(async () => {
      selectBtn.click();
    });

    // The StayActionDialog should now be mounted with onConfirm
    await waitFor(() => {
      expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
    });

    expect(stayDialogOnConfirm).toBeTruthy();

    // Confirm check-in (triggers stayMutation.mutate)
    await act(async () => {
      stayDialogOnConfirm!({
        action: "check_in",
        timestampIso: "2025-01-10T12:00:00Z",
        note: null,
        applyToGroup: true,
      });
    });
  }

  it("invalidates queries on partial failure (some reservations succeed, then one fails)", async () => {
    // First call succeeds, second call fails
    mockUpdateReservationStay
      .mockResolvedValueOnce({ id: "res-1", stay_status: "checked_in" })
      .mockRejectedValueOnce(new Error("Erro de conexão"));

    await triggerCheckinMutation();

    // Wait for the mutation to settle (error path)
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Nao foi possivel registrar",
          variant: "destructive",
        }),
      );
    });

    // THE BUG: onError does NOT invalidate queries, so the cache stays stale.
    // After the fix, the following assertions should pass:
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: reservationKeys.todayReservations("hotel-1", "2025-01-06", "2025-01-20"),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: reservationKeys.allByHotel(),
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: reservationKeys.todayActivity("hotel-1", "2025-01-10T00:00:00Z"),
    });
  });

  describe("signature payload forwarding (regression)", () => {
    it("does not crash when signature is provided in the payload", async () => {
      mockUpdateReservationStay.mockResolvedValueOnce({
        id: "res-1",
        stay_status: "checked_in",
      });

      // Trigger the checkin flow
      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      const quickCheckinBtn = screen.getByTestId("quick-checkin-btn");
      await act(async () => {
        quickCheckinBtn.click();
      });

      const selectBtn = screen.getByTestId("select-reservation-res-2");
      await act(async () => {
        selectBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // The signature payload - the bug was that handleConfirmStayChange
      // did not include signature in the payload passed to stayMutation.mutate
      const mockSignaturePayload = {
        signedByName: "John Doe",
        dataUrl: "data:image/png;base64,mock",
        consentText: "I consent to the terms",
        consentVersion: "1.0",
        signedAt: "2025-01-10T12:00:00Z",
      };

      // Confirm with signature payload
      await act(async () => {
        stayDialogOnConfirm!({
          action: "check_in",
          timestampIso: "2025-01-10T12:00:00Z",
          note: null,
          applyToGroup: true,
          signature: mockSignaturePayload,
        });
      });

      // After the fix: mutation should complete successfully with signature in payload
      await waitFor(() => {
        expect(mockUpdateReservationStay).toHaveBeenCalled();
      });
    });

    it("does not crash when signature is undefined", async () => {
      mockUpdateReservationStay.mockResolvedValueOnce({
        id: "res-1",
        stay_status: "checked_in",
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      const quickCheckinBtn = screen.getByTestId("quick-checkin-btn");
      await act(async () => {
        quickCheckinBtn.click();
      });

      const selectBtn = screen.getByTestId("select-reservation-res-2");
      await act(async () => {
        selectBtn.click();
      });

      await waitFor(() => {
        expect(screen.getByTestId("stay-action-dialog")).toBeInTheDocument();
      });

      // Confirm without signature (undefined)
      await act(async () => {
        stayDialogOnConfirm!({
          action: "check_in",
          timestampIso: "2025-01-10T12:00:00Z",
          note: null,
          applyToGroup: true,
          signature: undefined,
        });
      });

      // Should still work without crashing
      expect(mockUpdateReservationStay).toHaveBeenCalled();
    });
  });
});
