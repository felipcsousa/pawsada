import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: jest.fn() }),
}));

const mockUseOnboardingStatus = jest.fn();
const mockSetCurrentStep = jest.fn();

jest.mock("@/hooks/useOnboardingStatus", () => ({
  useOnboardingStatus: () => mockUseOnboardingStatus(),
}));

jest.mock("@/domains/onboarding", () => ({
  useOnboardingStore: (selector?: (state: { setCurrentStep: typeof mockSetCurrentStep }) => unknown) => {
    const state = { setCurrentStep: mockSetCurrentStep };
    return typeof selector === "function" ? selector(state) : state;
  },
}));

jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn().mockResolvedValue(null),
}));

jest.mock("@/domains/wings", () => ({
  ...jest.requireActual("@/domains/wings"),
  fetchWingsByHotel: jest.fn().mockResolvedValue([]),
}));

jest.mock("@/domains/reservations", () => {
  const actual = jest.requireActual("@/domains/reservations");
  return {
    ...actual,
    fetchReservations: jest.fn().mockResolvedValue([]),
    fetchHotelActivity: jest.fn().mockResolvedValue([]),
    getAvailabilityWindow: jest.fn().mockReturnValue({
      startIso: "2025-01-06",
      endIso: "2025-01-20",
    }),
    buildWingCalendar: jest.fn().mockReturnValue([]),
    createCapacityContext: jest.fn().mockReturnValue({}),
    invalidateReservationQueries: jest.fn(),
    todayBaseTargets: jest.fn().mockReturnValue([]),
  };
});

jest.mock("@/domains/platform/analytics", () => ({
  __esModule: true,
  Analytics: { track: jest.fn() },
}));

jest.mock("@/views/app/dashboard/DashboardHeader", () => ({
  DashboardHeader: () => <div data-testid="dashboard-header" />,
}));
jest.mock("@/views/app/dashboard/StatsHero", () => ({
  StatsHero: () => <div data-testid="stats-hero" />,
}));
jest.mock("@/views/app/dashboard/KpiGrid", () => ({
  KpiGrid: () => <div data-testid="kpi-grid" />,
}));
jest.mock("@/views/app/dashboard/TimelineCarousel", () => ({
  TimelineCarousel: () => <div data-testid="timeline-carousel" />,
}));
jest.mock("@/views/app/dashboard/ActivityFeed", () => ({
  ActivityFeed: () => <div data-testid="activity-feed" />,
}));
jest.mock("@/views/app/dashboard/OccupancyChart", () => ({
  OccupancyChart: () => <div data-testid="occupancy-chart" />,
}));
jest.mock("@/views/app/reservations/StayActionDialog", () => ({
  StayActionDialog: () => <div data-testid="stay-action-dialog" />,
}));
jest.mock("@/views/app/today/utils", () => ({
  buildActivityFeedItems: jest.fn().mockReturnValue([]),
  buildWeeklyOccupancyChartData: jest.fn().mockReturnValue([]),
  getActivitySinceIso: jest.fn().mockReturnValue("2025-01-10T00:00:00Z"),
  getWeekRangeForToday: jest.fn().mockReturnValue({
    startIso: "2025-01-06",
    endIso: "2025-01-12",
  }),
}));

import TodayPage from "@/views/app/today/TodayPage";

describe("TodayPage – lightweight setup reminder (no modal/checklist)", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-10T12:00:00Z"));
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  describe("setup reminder visibility", () => {
    it("shows reminder when hotel is not published", async () => {
      mockUseOnboardingStatus.mockReturnValue({
        hotel: null,
        hasPublishedHotel: false,
        tasks: [],
        loading: false,
        readyToPublish: false,
        error: null,
        refetch: jest.fn(),
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      // Lightweight CTA link to /onboarding
      const link = screen.getByRole("link", { name: /continuar configuração/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/onboarding");
    });

    it("shows 'Publicar agora' CTA when ready to publish", async () => {
      mockUseOnboardingStatus.mockReturnValue({
        hotel: null,
        hasPublishedHotel: false,
        tasks: [],
        loading: false,
        readyToPublish: true,
        error: null,
        refetch: jest.fn(),
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      const link = screen.getByRole("link", { name: /publicar agora/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/onboarding");
    });

    it("targets step 3 before navigating when the CTA is publish-ready", async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      mockUseOnboardingStatus.mockReturnValue({
        hotel: null,
        hasPublishedHotel: false,
        tasks: [
          { key: "identity", title: "Dados", description: "", done: true },
          { key: "species", title: "Espécies", description: "", done: true },
          { key: "publicPage", title: "Página pública", description: "", done: true },
        ],
        loading: false,
        readyToPublish: true,
        error: null,
        refetch: jest.fn(),
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByRole("link", { name: /publicar agora/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole("link", { name: /publicar agora/i }));

      expect(mockSetCurrentStep).toHaveBeenCalledWith(3);
    });

    it("hides reminder when hotel is already published", async () => {
      mockUseOnboardingStatus.mockReturnValue({
        hotel: { id: "hotel-1", name: "My Hotel" },
        hasPublishedHotel: true,
        tasks: [],
        loading: false,
        readyToPublish: false,
        error: null,
        refetch: jest.fn(),
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      // No setup reminder should appear
      expect(screen.queryByRole("link", { name: /continuar configuração/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /publicar agora/i })).not.toBeInTheDocument();
    });

    it("does NOT show embedded onboarding task cards or checklist", async () => {
      mockUseOnboardingStatus.mockReturnValue({
        hotel: null,
        hasPublishedHotel: false,
        tasks: [],
        loading: false,
        readyToPublish: false,
        error: null,
        refetch: jest.fn(),
      });

      render(<TodayPage />, { wrapper });

      await waitFor(() => {
        expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
      });

      // Verify lightweight CTA - no modal, no checklist, no task cards
      expect(screen.getByRole("link", { name: /continuar configuração/i })).toBeInTheDocument();
      expect(screen.queryByText(/identidade do hotel/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/especialidades e portes/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/concluído/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/pendente/i)).not.toBeInTheDocument();
    });
  });
});
