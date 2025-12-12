import { render, screen, fireEvent, act } from "@testing-library/react";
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

jest.mock("@/lib/supabase/hotels", () => ({
  checkSlugAvailability: jest.fn().mockResolvedValue({ available: true, suggestions: [] }),
  publishHotel: jest.fn().mockResolvedValue({
    id: "hotel-1",
    slug: "hotel-teste",
    original_slug: "hotel-teste",
  }),
  uploadHotelCover: jest.fn().mockResolvedValue("https://example.com/cover.webp"),
  fetchHotelByOwner: jest.fn().mockResolvedValue(null),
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

  it("updates the onboarding store as the description changes", async () => {
    setupStore();
    render(
      <OnboardingStatusProvider>
        <Step3Requirements />
      </OnboardingStatusProvider>,
    );

    const textarea = screen.getByLabelText(/Descreva seu hotel/i);
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Descrição com pelo menos quarenta caracteres para teste." } });
    });

    expect(useOnboardingStore.getState().step3Data?.description).toBe(
      "Descrição com pelo menos quarenta caracteres para teste."
    );
  });
});
