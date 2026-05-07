import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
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

jest.mock("@/hooks/useOnboardingStatus", () => ({
  useOnboardingStatus: () => ({
    hotel: null,
    hasDraft: false,
    hasPublishedHotel: false,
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

describe("TodayPage – setup reminder for incomplete accounts", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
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

  it("shows a setup reminder linking to /onboarding when the hotel is not published", async () => {
    render(<TodayPage />, { wrapper });

    await waitFor(() => {
      expect(screen.getByTestId("dashboard-header")).toBeInTheDocument();
    });

    // Should show a setup reminder with a link to /onboarding
    const setupLink = screen.getByRole("link", { name: /continuar configuração/i });
    expect(setupLink).toBeInTheDocument();
    expect(setupLink).toHaveAttribute("href", "/onboarding");

    // Should NOT show embedded onboarding task cards, checklist, or readiness states
    expect(screen.queryByText(/identidade do hotel/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/especialidades e portes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/concluído/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/pendente/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/retomar onboarding/i)).not.toBeInTheDocument();
  });
});
