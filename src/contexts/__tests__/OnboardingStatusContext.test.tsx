import { render, screen, waitFor } from "@testing-library/react";
import { OnboardingStatusProvider } from "../OnboardingStatusContext";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import type { HotelRecord } from "@/lib/supabase/hotels";

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-123" } }),
}));

const fetchHotelByOwnerMock = jest.fn();
jest.mock("@/lib/supabase/hotels", () => ({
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
  beforeEach(() => {
    fetchHotelByOwnerMock.mockReset();
  });

  it("marks onboarding as required when no hotel exists", async () => {
    fetchHotelByOwnerMock.mockResolvedValue(null);

    render(
      <OnboardingStatusProvider>
        <Consumer />
      </OnboardingStatusProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("requires").textContent).toBe("yes"));
    expect(screen.getByTestId("draft").textContent).toBe("no");
    expect(screen.getByTestId("published").textContent).toBe("no");
  });

  it("detects published hotels", async () => {
    fetchHotelByOwnerMock.mockResolvedValue({ is_published: true } as HotelRecord);

    render(
      <OnboardingStatusProvider>
        <Consumer />
      </OnboardingStatusProvider>,
    );

    await waitFor(() => expect(screen.getByTestId("published").textContent).toBe("yes"));
    expect(screen.getByTestId("requires").textContent).toBe("no");
  });
});
