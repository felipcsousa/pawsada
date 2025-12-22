import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { Step3Requirements } from "../steps/Step3Requirements";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { Step1Data, Step2Data } from "@/lib/schemas/onboardingSchemas";
import { OnboardingStatusProvider } from "@/contexts/OnboardingStatusContext";

afterEach(() => {
  act(() => {
    useOnboardingStore.getState().resetOnboarding({ preserveOwnerId: false });
  });
});

const buildStep1Data = (): Step1Data => ({
  hotelName: "Hotel Teste",
  address: {
    cep: "12345678",
    street: "Rua Um",
    number: "10",
    complement: "Sala 1",
    neighborhood: "Centro",
    city: "São Paulo",
    state: "SP",
  },
  whatsapp: "11999999999",
  showWhatsappPublic: true,
  email: "teste@hotel.com",
  showEmailPublic: true,
  checkInTime: "14:00",
  checkOutTime: "12:00",
  showHoursPublic: true,
});

const buildStep2Data = (): Step2Data => ({
  acceptsDogs: true,
  acceptsCats: false,
  dogSizes: ["small"],
  notes: "",
});

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "user-1" },
  }),
}));

jest.mock("@/components/onboarding/OnboardingSummary", () => ({
  OnboardingSummary: () => <div data-testid="summary" />,
}));

const refetchOnboardingStatusMock = jest.fn().mockResolvedValue(undefined);

jest.mock("@/hooks/useOnboardingStatus", () => ({
  useOnboardingStatus: () => ({
    loading: false,
    hotel: null,
    hasPublishedHotel: false,
    hasDraft: false,
    requiresOnboarding: true,
    tasks: [],
    allTasksCompleted: false,
    readyToPublish: false,
    error: null,
    refetch: refetchOnboardingStatusMock,
  }),
}));

describe("Step3Requirements", () => {
  const setupStore = () => {
    act(() => {
      useOnboardingStore.setState({
        step1Data: buildStep1Data(),
        step2Data: buildStep2Data(),
        ownerId: "user-1",
      });
    });
  };

  beforeEach(() => {
    refetchOnboardingStatusMock.mockClear();
    refetchOnboardingStatusMock.mockResolvedValue(undefined);
  });

  it("updates the onboarding store as the description changes", async () => {
    setupStore();
    render(
      <Step3Requirements />
    );

    const textarea = screen.getByLabelText(/Descreva seu hotel/i);

    act(() => {
      fireEvent.change(textarea, { target: { value: "Descrição com pelo menos quarenta caracteres para teste." } });
    });

    // Use waitFor to allow for state updates to propagate
    await waitFor(() => {
      expect(useOnboardingStore.getState().step3Data?.description).toBe(
        "Descrição com pelo menos quarenta caracteres para teste."
      );
    }, { timeout: 3000 });
  });
});
