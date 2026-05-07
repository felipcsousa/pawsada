import { render, screen } from "@testing-library/react";
import CapacitySettings from "../CapacitySettings";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

jest.mock("@/hooks/useAuth");
jest.mock("@tanstack/react-query");
jest.mock("@/hooks/use-toast");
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
jest.mock("lucide-react", () => ({
  Loader2: () => <div data-testid="loader" className="animate-spin" />,
  PawPrint: () => <div data-testid="paw-print" />,
  Trash2: () => <div data-testid="trash-2" />,
  CheckCircle2: () => <div data-testid="check-circle" />,
  Info: () => <div data-testid="info" />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) => (open ? <div data-testid="dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("CapacitySettings accessibility - no nested buttons", () => {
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
      capacity_control: true,
    },
  ];

  beforeEach(() => {
    (useAuth as jest.Mock).mockReturnValue({ user: { id: "user-1" } });
    (useToast as jest.Mock).mockReturnValue({ toast: jest.fn() });
    (useMutation as jest.Mock).mockReturnValue({ mutate: jest.fn(), isPending: false });
    (useQuery as jest.Mock).mockImplementation(({ queryKey }) => {
      if (queryKey[0] === "hotel:owner") return { data: { id: "hotel-1" }, isLoading: false };
      if (queryKey[0] === "hotel:wings") return { data: mockWings, isLoading: false };
      return { data: null, isLoading: false };
    });
  });

  it("does not nest a button element inside another button element", () => {
    render(<CapacitySettings />);

    const deleteButton = screen.getByLabelText("Remover ala Ala Teste");
    const parent = deleteButton.closest("button");
    expect(parent).toBe(deleteButton);
  });

  it("renders the wing item as a div with role=button and tabIndex=0", () => {
    const { container } = render(<CapacitySettings />);

    const wingItems = container.querySelectorAll("[data-testid='wing-item']");
    expect(wingItems.length).toBeGreaterThanOrEqual(1);

    wingItems.forEach((item) => {
      expect(item.tagName).toBe("DIV");
      expect(item).toHaveAttribute("role", "button");
      expect(item).toHaveAttribute("tabIndex", "0");
    });
  });
});
