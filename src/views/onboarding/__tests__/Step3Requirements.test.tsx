import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { Step3Requirements } from "../steps/Step3Requirements";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { Step1Data, Step2Data } from "@/lib/schemas/onboardingSchemas";
import { checkSlugAvailability, hotelKeys, publishHotel, uploadHotelCover } from "@/domains/hotels";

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

jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  checkSlugAvailability: jest.fn(),
  publishHotel: jest.fn(),
  uploadHotelCover: jest.fn(),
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
  const renderWithQueryClient = (props?: Partial<ComponentProps<typeof Step3Requirements>>) => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <Step3Requirements {...props} />
      </QueryClientProvider>,
    );

    return queryClient;
  };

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
    (checkSlugAvailability as jest.Mock).mockResolvedValue({ available: true, suggestions: [] });
    (publishHotel as jest.Mock).mockResolvedValue({
      id: "hotel-123",
      slug: "hotel-teste",
      original_slug: "hotel-teste",
      is_published: true,
    });
    (uploadHotelCover as jest.Mock).mockResolvedValue("https://example.com/cover.webp");
    jest.spyOn(window, "open").mockImplementation(() => null);
  });

  it("updates the onboarding store as the description changes", async () => {
    setupStore();
    renderWithQueryClient();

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

  it("stores the published hotel in the owner query cache before refetching onboarding status", async () => {
    setupStore();
    const queryClient = renderWithQueryClient();
    const setQueryDataSpy = jest.spyOn(queryClient, "setQueryData");

    fireEvent.change(screen.getByLabelText(/Descreva seu hotel/i), {
      target: { value: "Descrição com pelo menos quarenta caracteres para publicar." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publicar agora/i }));

    await waitFor(() => {
      expect(publishHotel).toHaveBeenCalled();
    });

    const publishedHotel = {
      id: "hotel-123",
      slug: "hotel-teste",
      original_slug: "hotel-teste",
      is_published: true,
    };

    expect(setQueryDataSpy).toHaveBeenCalledWith(hotelKeys.byOwner("user-1"), publishedHotel);
    expect(refetchOnboardingStatusMock).toHaveBeenCalledTimes(1);
    expect(setQueryDataSpy.mock.invocationCallOrder[0]).toBeLessThan(
      refetchOnboardingStatusMock.mock.invocationCallOrder[0],
    );
  });

  it("flushes pending onboarding autosave before publishing", async () => {
    setupStore();
    const flushPending = jest.fn().mockResolvedValue({ success: true });
    renderWithQueryClient({ onFlushDraft: flushPending });

    fireEvent.change(screen.getByLabelText(/Descreva seu hotel/i), {
      target: { value: "Descrição com pelo menos quarenta caracteres para publicar." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publicar agora/i }));

    await waitFor(() => {
      expect(publishHotel).toHaveBeenCalled();
    });

    expect(flushPending).toHaveBeenCalledTimes(1);
    expect(flushPending.mock.invocationCallOrder[0]).toBeLessThan(
      (publishHotel as jest.Mock).mock.invocationCallOrder[0],
    );
  });

  it("does not mark step 3 complete when autosave flush fails before publishing", async () => {
    setupStore();
    const flushPending = jest.fn().mockResolvedValue({ success: false, error: "Falha temporária" });
    renderWithQueryClient({ onFlushDraft: flushPending });

    fireEvent.change(screen.getByLabelText(/Descreva seu hotel/i), {
      target: { value: "Descrição com pelo menos quarenta caracteres para publicar." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Publicar agora/i }));

    await waitFor(() => {
      expect(flushPending).toHaveBeenCalled();
    });

    expect(publishHotel).not.toHaveBeenCalled();
    expect(useOnboardingStore.getState().completedSteps).not.toContain(3);
  });
});
