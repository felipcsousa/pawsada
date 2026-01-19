import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CapacitySettings from "../CapacitySettings";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Mock dependencies
jest.mock("@/hooks/useAuth");
jest.mock("@tanstack/react-query");
jest.mock("@/hooks/use-toast");
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/lib/supabase/hotels", () => ({
  fetchHotelByOwner: jest.fn(),
}));
jest.mock("@/lib/supabase/wings", () => ({
  fetchWingsByHotel: jest.fn(),
  deleteWing: jest.fn(),
  upsertWing: jest.fn(),
}));

// Mock Lucide icons
jest.mock("lucide-react", () => ({
  Loader2: () => <div data-testid="loader" />,
  PawPrint: () => <div data-testid="paw-print" />,
  Trash2: () => <div data-testid="trash-2" />,
  CheckCircle2: () => <div data-testid="check-circle" />,
  Info: () => <div data-testid="info" />,
}));

// Mock UI components if necessary (usually not needed if they are simple, but if they cause issues...)
// But let's try without mocking them first, assuming they work.
// If valid imports fail, it might be due to barrel files?
// src/components/ui/card.tsx -> usually exports { Card ... }
// src/components/ui/button.tsx -> { Button ... }

describe("CapacitySettings", () => {
  const mockUser = { id: "user-1" };
  const mockHotel = { id: "hotel-1" };
  const mockWings = [
    {
      id: "wing-1",
      name: "Ala Teste",
      max_pets: 10,
      sharing_policy: "exclusive",
      pricing_strategy: "per_pet",
      allowed_species: ["dog"],
      price_per_pet: 100,
      base_daily_rate: 0,
      additional_pet_rate: null,
      max_pets_per_reservation: null,
      notes: null,
      is_active: true,
      // capacity_control might be missing in mock if type requires it?
      capacity_control: true,
    },
  ];

  beforeEach(() => {
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (useToast as jest.Mock).mockReturnValue({ toast: jest.fn() });
    (useMutation as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
    });

    // Default mock implementation for useQuery
    (useQuery as jest.Mock).mockImplementation(({ queryKey }) => {
      if (queryKey[0] === "hotel:owner") {
        return { data: mockHotel, isLoading: false };
      }
      if (queryKey[0] === "hotel:wings") {
        return { data: mockWings, isLoading: false };
      }
      return { data: null, isLoading: false };
    });
  });

  it("renders the delete button with correct aria-label", () => {
    render(<CapacitySettings />);

    const deleteButton = screen.getByLabelText("Remover ala Ala Teste");
    expect(deleteButton).toBeInTheDocument();
  });

  it("renders species toggle buttons with aria-pressed attribute", () => {
    render(<CapacitySettings />);

    // In "Nova ala" or editing form mode
    // The component defaults to selecting the first wing if available

    // Find the dog button (should be pressed for the mock wing)
    // We use getAll because the wing list item is also a button containing "Cães" text
    const buttons = screen.getAllByRole("button", { name: /Cães/i });
    const toggleButton = buttons.find(btn => btn.getAttribute("aria-pressed") !== null);

    expect(toggleButton).toHaveAttribute("aria-pressed", "true");

    // Find the cat button (should not be pressed)
    // The previous text used "Gatos", let's verify if "Gatos" or "Cães" is correct.
    // The component maps speciesValues ["dog", "cat"] to "Cães" and "Gatos" (lines 480).
    const catButtons = screen.getAllByRole("button", { name: /Gatos/i });
    const catToggleButton = catButtons.find(btn => btn.getAttribute("aria-pressed") !== null);

    expect(catToggleButton).toHaveAttribute("aria-pressed", "false");
  });
});
