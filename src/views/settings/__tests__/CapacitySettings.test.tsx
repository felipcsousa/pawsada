import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import CapacitySettings from "../CapacitySettings";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// Mock dependencies
jest.mock("@/hooks/useAuth");
jest.mock("@tanstack/react-query");
jest.mock("@/hooks/use-toast");
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: jest.fn(),
}));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/domains/hotels", () => ({
  ...jest.requireActual("@/domains/hotels"),
  fetchHotelByOwner: jest.fn(),
}));
jest.mock("@/domains/wings", () => ({
  ...jest.requireActual("@/domains/wings"),
  fetchWingsByHotel: jest.fn(),
  deleteWing: jest.fn(),
  upsertWing: jest.fn(),
}));

// Mock Lucide icons
jest.mock("lucide-react", () => ({
  Loader2: () => <div data-testid="loader" className="animate-spin" />,
  PawPrint: () => <div data-testid="paw-print" />,
  Trash2: () => <div data-testid="trash-2" />,
  CheckCircle2: () => <div data-testid="check-circle" />,
  Info: () => <div data-testid="info" />,
}));

// Mock Dialog component
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) => (open ? <div data-testid="dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-header">{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-title">{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-description">{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-footer">{children}</div>,
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children, open }: { children: React.ReactNode; open: boolean }) => (open ? <div data-testid="drawer">{children}</div> : null),
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div data-testid="drawer-content">{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div data-testid="drawer-header">{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div data-testid="drawer-title">{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div data-testid="drawer-description">{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div data-testid="drawer-footer">{children}</div>,
}));

jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children, open }: { children: React.ReactNode; open?: boolean }) => <div data-testid="collapsible">{children}</div>,
  CollapsibleContent: ({ children }: { children: React.ReactNode }) => <div data-testid="collapsible-content">{children}</div>,
  CollapsibleTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { useIsMobile } from "@/hooks/use-mobile";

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
    (useIsMobile as jest.Mock).mockReturnValue(false);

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

  it("opens confirmation dialog when delete button is clicked", async () => {
    render(<CapacitySettings />);

    const deleteButton = screen.getByLabelText("Remover ala Ala Teste");
    fireEvent.click(deleteButton);

    const dialogTitle = await screen.findByText("Remover ala");
    expect(dialogTitle).toBeInTheDocument();

    expect(screen.getByText("Tem certeza que deseja remover esta ala? Esta ação não pode ser desfeita.")).toBeInTheDocument();

    // Check for Cancel and Remove buttons
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
  });

  it("shows 'Controle de Vagas' as the capacity toggle label", () => {
    render(<CapacitySettings />);
    expect(screen.getByText("Controle de Vagas")).toBeInTheDocument();
  });

  it("shows 'Automático' state label when capacity control is ON", () => {
    render(<CapacitySettings />);
    expect(screen.getByText("Automático")).toBeInTheDocument();
  });

  it("shows auto-blocking explanation text visible on all devices", () => {
    render(<CapacitySettings />);
    expect(screen.getByText(/sistema bloqueará automaticamente novas reservas/i)).toBeInTheDocument();
  });

  it("associates the wing name label with its input via htmlFor/id", () => {
    render(<CapacitySettings />);

    const label = screen.getByText("Nome da ala");
    expect(label).toHaveAttribute("for", "wing-name");

    const input = document.getElementById("wing-name");
    expect(input).toBeInTheDocument();
    expect(input?.tagName).toBe("INPUT");
  });

  it("shows explicit scope in the coming-soon card instead of ambiguous copy", () => {
    render(<CapacitySettings />);

    expect(screen.getByText(/capacidade, espécies e preços estão ativas/i)).toBeInTheDocument();
  });

  it("renders Skeleton placeholders instead of Loader2 spinner while wings are loading (desktop)", () => {
    (useIsMobile as jest.Mock).mockReturnValue(false);
    (useQuery as jest.Mock).mockImplementation(({ queryKey }) => {
      if (queryKey[0] === "hotel:owner") return { data: mockHotel, isLoading: false };
      if (queryKey[0] === "hotel:wings") return { data: [], isLoading: true };
      return { data: null, isLoading: false };
    });

    const { container } = render(<CapacitySettings />);

    // Should NOT render Loader2 spinner (no animate-spin while loading data)
    expect(container.querySelectorAll(".animate-spin").length).toBe(0);

    // Should render Skeleton placeholders (wing card shapes)
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("renders Skeleton placeholders while wings are loading (mobile)", () => {
    (useIsMobile as jest.Mock).mockReturnValue(true);
    (useQuery as jest.Mock).mockImplementation(({ queryKey }) => {
      if (queryKey[0] === "hotel:owner") return { data: mockHotel, isLoading: false };
      if (queryKey[0] === "hotel:wings") return { data: [], isLoading: true };
      return { data: null, isLoading: false };
    });

    const { container } = render(<CapacitySettings />);

    expect(container.querySelectorAll(".animate-spin").length).toBe(0);

    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows auto-blocking explanation text on mobile too", () => {
    (useIsMobile as jest.Mock).mockReturnValue(true);

    render(<CapacitySettings />);

    // On mobile, the form is inside a Drawer. Click the wing to open it.
    const wingItem = screen.getByTestId("wing-item");
    fireEvent.click(wingItem);

    // The auto-blocking explanation must be visible even when isMobile is true
    expect(screen.getByText(/sistema bloqueará automaticamente novas reservas/i)).toBeInTheDocument();
  });
});

describe("CapacitySettings - Manual mode", () => {
  const mockUser = { id: "user-1" };
  const mockHotel = { id: "hotel-1" };
  const manualWing = {
    id: "wing-manual",
    name: "Ala Manual",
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
    capacity_control: false,
  };
  const manualWings = [manualWing];

  beforeEach(() => {
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (useToast as jest.Mock).mockReturnValue({ toast: jest.fn() });
    (useMutation as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
    });
    (useIsMobile as jest.Mock).mockReturnValue(false);

    (useQuery as jest.Mock).mockImplementation(({ queryKey }) => {
      if (queryKey[0] === "hotel:owner") return { data: mockHotel, isLoading: false };
      if (queryKey[0] === "hotel:wings") return { data: manualWings, isLoading: false };
      return { data: null, isLoading: false };
    });
  });

  it("shows 'Manual' state label when capacity control is OFF", () => {
    render(<CapacitySettings />);
    const manualElements = screen.getAllByText("Manual");
    expect(manualElements.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/esta ala não possui limite de vagas no sistema/i)).toBeInTheDocument();
  });
});
