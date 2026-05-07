import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import Onboarding from "../Onboarding";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { fetchHotelByOwner } from "@/domains/hotels";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

const syncOwner = jest.fn();
const hydrateFromServer = jest.fn();
const useOnboardingStoreMock = {
  currentStep: 1,
  currentSubStep: 1,
  completedSteps: [],
  syncOwner,
  hydrateFromServer,
  step1Data: null,
};

jest.mock("@/hooks/useAuth");
jest.mock("@/hooks/useOnboardingStore");
jest.mock("@/hooks/useOnboardingAutosave", () => ({
  useOnboardingAutosave: () => ({ flushPending: jest.fn() }),
}));
jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn(),
}));
jest.mock("../steps/Step1aContact", () => ({
  Step1aContact: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-1a">
      <button onClick={onExit} data-testid="exit-step-1a">Exit Step 1a</button>
    </div>
  ),
}));
jest.mock("../steps/Step1bAddress", () => ({
  Step1bAddress: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-1b">
      <button onClick={onExit} data-testid="exit-step-1b">Exit Step 1b</button>
    </div>
  ),
}));
jest.mock("../steps/Step2Species", () => ({
  Step2Species: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-2">
      <button onClick={onExit} data-testid="exit-step-2">Exit Step 2</button>
    </div>
  ),
}));
jest.mock("../steps/Step3aConfig", () => ({
  Step3aConfig: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-3a">
      <button onClick={onExit} data-testid="exit-step-3a">Exit Step 3a</button>
    </div>
  ),
}));
jest.mock("../steps/Step3bReview", () => ({
  Step3bReview: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-3b">
      <button onClick={onExit} data-testid="exit-step-3b">Exit Step 3b</button>
    </div>
  ),
}));

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
} as const;

function renderOnboarding() {
  return render(
    <AppRouterContext.Provider value={mockRouter as AppRouterInstance}>
      <Onboarding />
    </AppRouterContext.Provider>
  );
}

describe("Onboarding – exit navigates to /today", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(null);
    (useOnboardingStore as jest.Mock).mockReturnValue(useOnboardingStoreMock);
  });

  it("exits to /today when clicking exit on step 1a", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });

    renderOnboarding();

    await waitFor(() => {
      expect(screen.getByTestId("step-1a")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-1a"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });

  it("exits to /today when clicking exit on step 2", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });
    (useOnboardingStore as jest.Mock).mockReturnValue({
      ...useOnboardingStoreMock,
      currentStep: 2,
    });

    renderOnboarding();

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-2"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });

  it("exits to /today when clicking exit on step 3a", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });
    (useOnboardingStore as jest.Mock).mockReturnValue({
      ...useOnboardingStoreMock,
      currentStep: 3,
    });

    renderOnboarding();

    await waitFor(() => {
      expect(screen.getByTestId("step-3a")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-3a"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });
});
