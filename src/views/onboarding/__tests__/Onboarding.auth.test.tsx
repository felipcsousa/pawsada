import { render, screen, waitFor } from "@testing-library/react";
import Onboarding from "../Onboarding";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { fetchHotelByOwner } from "@/domains/hotels";

jest.mock("@/hooks/useAuth");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/hooks/useOnboardingStore");
jest.mock("@/hooks/useOnboardingAutosave", () => ({
  useOnboardingAutosave: () => ({ flushPending: jest.fn() }),
}));
jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn(),
}));
jest.mock("../steps/Step1aContact", () => ({
  Step1aContact: () => <div data-testid="step-1a" />,
}));
jest.mock("../steps/Step1bAddress", () => ({
  Step1bAddress: () => <div data-testid="step-1b" />,
}));
jest.mock("../steps/Step2Species", () => ({
  Step2Species: () => <div data-testid="step-2" />,
}));
jest.mock("../steps/Step3aConfig", () => ({
  Step3aConfig: () => <div data-testid="step-3a" />,
}));
jest.mock("../steps/Step3bReview", () => ({
  Step3bReview: () => <div data-testid="step-3b" />,
}));

describe("Onboarding auth syncing", () => {
  const syncOwner = jest.fn();
  const hydrateFromServer = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(null);
    (useOnboardingStore as jest.Mock).mockReturnValue({
      currentStep: 1,
      currentSubStep: 1,
      completedSteps: [],
      syncOwner,
      hydrateFromServer,
      step1Data: null,
    });
  });

  it("does not clear onboarding storage while auth is still loading", () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: true });

    render(<Onboarding />);

    expect(syncOwner).not.toHaveBeenCalled();
  });

  it("syncs the owner after auth finishes loading", async () => {
    (useAuth as jest.Mock)
      .mockReturnValueOnce({ user: null, loading: true })
      .mockReturnValueOnce({ user: { id: "user-123" }, loading: false });

    const { rerender } = render(<Onboarding />);
    rerender(<Onboarding />);

    await waitFor(() => {
      expect(syncOwner).toHaveBeenCalledWith("user-123");
    });
  });

  it("shows step content when auth resolves with no user and no draft", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });

    render(<Onboarding />);

    expect(screen.queryByText("Carregando seus dados...")).not.toBeInTheDocument();
    expect(screen.getByTestId("step-1a")).toBeInTheDocument();
  });

  it("shows spinner while auth is loading", () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: true });

    render(<Onboarding />);

    expect(screen.getByText("Carregando seus dados...")).toBeInTheDocument();
  });
});
