import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OnboardingStatusProvider } from "../OnboardingStatusContext";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import type { HotelRecord } from "@/domains/hotels";
import { hotelKeys } from "@/domains/hotels";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-123" } }),
}));

const fetchHotelByOwnerMock = jest.fn();
jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: (...args: unknown[]) => fetchHotelByOwnerMock(...args),
}));

const Consumer = () => {
  const status = useOnboardingStatus();
  return (
    <div>
      <span data-testid="requires">{status.requiresOnboarding ? "yes" : "no"}</span>
      <span data-testid="draft">{status.hasDraft ? "yes" : "no"}</span>
      <span data-testid="published">{status.hasPublishedHotel ? "yes" : "no"}</span>
    </div>
  );
};

describe("OnboardingStatusProvider", () => {
  const renderWithProvider = () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <OnboardingStatusProvider>
          <Consumer />
        </OnboardingStatusProvider>
      </QueryClientProvider>,
    );

    return queryClient;
  };

  beforeEach(() => {
    fetchHotelByOwnerMock.mockReset();
  });

  it("marks onboarding as required when no hotel exists", async () => {
    fetchHotelByOwnerMock.mockResolvedValue(null);

    renderWithProvider();

    await waitFor(() => expect(screen.getByTestId("requires").textContent).toBe("yes"));
    expect(screen.getByTestId("draft").textContent).toBe("no");
    expect(screen.getByTestId("published").textContent).toBe("no");
  });

  it("detects published hotels", async () => {
    fetchHotelByOwnerMock.mockResolvedValue({ is_published: true } as HotelRecord);

    renderWithProvider();

    await waitFor(() => expect(screen.getByTestId("published").textContent).toBe("yes"));
    expect(screen.getByTestId("requires").textContent).toBe("no");
  });

  it("updates status when the hotel owner query cache changes", async () => {
    const draftHotel = { id: "hotel-123", is_published: false } as HotelRecord;
    fetchHotelByOwnerMock.mockResolvedValue(draftHotel);

    const queryClient = renderWithProvider();

    await waitFor(() => expect(screen.getByTestId("draft").textContent).toBe("yes"));
    expect(screen.getByTestId("published").textContent).toBe("no");

    act(() => {
      queryClient.setQueryData(hotelKeys.byOwner("user-123"), {
        ...draftHotel,
        is_published: true,
      });
    });

    await waitFor(() => expect(screen.getByTestId("published").textContent).toBe("yes"));
    expect(screen.getByTestId("draft").textContent).toBe("no");
    expect(screen.getByTestId("requires").textContent).toBe("no");
  });
});
