import { render, screen, waitFor } from "@testing-library/react";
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
jest.mock("@/components/onboarding/OnboardingSidebar", () => ({
  OnboardingSidebar: () => <div data-testid="onboarding-sidebar" />,
}));
jest.mock("../steps/Step1Identity", () => ({
  Step1Identity: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-1">
      <button onClick={onExit} data-testid="exit-step-1">Exit Step 1</button>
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
jest.mock("../steps/Step3Requirements", () => ({
  Step3Requirements: ({ onExit }: { onExit?: () => void }) => (
    <div data-testid="step-3">
      <button onClick={onExit} data-testid="exit-step-3">Exit Step 3</button>
    </div>
  ),
}));

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
} as const;

function renderOnboarding(variant?: "page" | "modal") {
  return render(
    <AppRouterContext.Provider value={mockRouter as AppRouterInstance}>
      <Onboarding variant={variant} />
    </AppRouterContext.Provider>
  );
}

describe("Onboarding page variant – exit navigates to /today", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetchHotelByOwner as jest.Mock).mockResolvedValue(null);
    (useOnboardingStore as jest.Mock).mockReturnValue(useOnboardingStoreMock);
  });

  it("exits to /today when clicking exit on step 1 (page variant)", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });

    renderOnboarding("page");

    await waitFor(() => {
      expect(screen.getByTestId("step-1")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-1"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });

  it("exits to /today when clicking exit on step 2 (page variant)", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });
    (useOnboardingStore as jest.Mock).mockReturnValue({
      ...useOnboardingStoreMock,
      currentStep: 2,
    });

    renderOnboarding("page");

    await waitFor(() => {
      expect(screen.getByTestId("step-2")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-2"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });

  it("exits to /today when clicking exit on step 3 (page variant)", async () => {
    (useAuth as jest.Mock).mockReturnValue({ user: null, loading: false });
    (useOnboardingStore as jest.Mock).mockReturnValue({
      ...useOnboardingStoreMock,
      currentStep: 3,
    });

    renderOnboarding("page");

    await waitFor(() => {
      expect(screen.getByTestId("step-3")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("exit-step-3"));

    expect(mockRouter.push).toHaveBeenCalledWith("/today");
  });
});

import { fireEvent } from "@testing-library/react";
