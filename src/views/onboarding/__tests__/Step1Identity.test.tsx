import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Step1Identity } from "../steps/Step1Identity";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import { toast } from "sonner";

// Mocks
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock("@/lib/utils/addressUtils", () => ({
  fetchAddressByCEP: jest.fn(),
}));

// Mock store
const mockUpdateStep1Data = jest.fn();
const mockSetCurrentStep = jest.fn();
const mockMarkStepComplete = jest.fn();

jest.mock("@/hooks/useOnboardingStore", () => ({
  useOnboardingStore: jest.fn(() => ({
    step1Data: null,
    updateStep1Data: mockUpdateStep1Data,
    setCurrentStep: mockSetCurrentStep,
    markStepComplete: mockMarkStepComplete,
    lastSaveError: null,
    clearSaveError: jest.fn(),
  })),
}));

describe("Step1Identity Accessibility", () => {
  const onFlushDraft = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("adds accessibility attributes to inputs", async () => {
    render(<Step1Identity onFlushDraft={onFlushDraft} />);

    // Check for autocomplete attributes
    const hotelNameInput = screen.getByLabelText(/Nome do hotel/i);
    expect(hotelNameInput).toHaveAttribute("autocomplete", "organization");

    const cepInput = screen.getByLabelText(/CEP/i);
    expect(cepInput).toHaveAttribute("autocomplete", "postal-code");

    const streetInput = screen.getByLabelText(/Rua/i);
    expect(streetInput).toHaveAttribute("autocomplete", "address-line1");

    const cityInput = screen.getByLabelText(/Cidade/i);
    expect(cityInput).toHaveAttribute("autocomplete", "address-level2");

    const emailInput = screen.getByLabelText(/E-mail de contato/i);
    expect(emailInput).toHaveAttribute("autocomplete", "email");
  });

  it("shows aria-invalid and connects error message when validation fails", async () => {
    render(<Step1Identity onFlushDraft={onFlushDraft} />);

    // Submit form to trigger validation
    const submitButton = screen.getByRole("button", { name: /Continuar/i });
    fireEvent.click(submitButton);

    // Wait for validation errors
    await waitFor(() => {
        expect(screen.getByText(/Nome do hotel/i)).toBeInTheDocument();
    });

    // Check hotel name error
    const hotelNameInput = screen.getByLabelText(/Nome do hotel/i);
    await waitFor(() => {
       expect(hotelNameInput).toHaveAttribute("aria-invalid", "true");
    });

    // Check if aria-describedby points to an element that exists
    const describedBy = hotelNameInput.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    const errorElement = document.getElementById(describedBy!);
    expect(errorElement).toBeInTheDocument();
    expect(errorElement).toHaveTextContent(/Nome deve ter ao menos/i); // Actual validation message
  });

  it("advances to the next step without calling onExit when clicking Continuar", async () => {
    const onExit = jest.fn();
    (useOnboardingStore as jest.Mock).mockReturnValueOnce({
      step1Data: {
        hotelName: "Pet Paradise Hotel",
        address: {
          cep: "38400000",
          street: "Rua das Flores",
          number: "123",
          neighborhood: "Centro",
          city: "Uberlândia",
          state: "MG",
        },
        whatsapp: "34999999999",
        showWhatsappPublic: true,
        showEmailPublic: true,
        showHoursPublic: true,
        email: "hotel@example.com",
        checkInTime: "14:00",
        checkOutTime: "12:00",
      },
      updateStep1Data: mockUpdateStep1Data,
      setCurrentStep: mockSetCurrentStep,
      markStepComplete: mockMarkStepComplete,
      lastSaveError: null,
      clearSaveError: jest.fn(),
    });

    render(<Step1Identity onFlushDraft={onFlushDraft} onExit={onExit} />);

    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    await waitFor(() => {
      expect(mockSetCurrentStep).toHaveBeenCalledWith(2);
    });
    expect(onExit).not.toHaveBeenCalled();
  });
});
