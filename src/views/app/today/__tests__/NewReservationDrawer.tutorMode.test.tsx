import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { HotelRecord } from "@/domains/hotels";
import type { WingAvailabilityPayload } from "@/domains/reservations";

jest.mock("@/hooks/useReservationSelection", () => ({
  useReservationSelection: () => ({
    species: "dog",
    setSpecies: jest.fn(),
    petCount: 1,
    setPetCount: jest.fn(),
    checkIn: "2024-06-01",
    setCheckIn: jest.fn(),
    checkOut: "2024-06-02",
    setCheckOut: jest.fn(),
    speciesOptions: ["dog"],
    allocation: {
      status: "success",
      assignments: [
        {
          wing: { id: "wing-1", name: "Ala Teste" },
          petCount: 1,
        },
      ],
    },
    quote: { totalAmount: 100, totalNights: 1, allocationCount: 1 },
    validationMessage: null,
    wingsForSpecies: [{ id: "wing-1", name: "Ala Teste" }],
  }),
}));

jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showWarning: jest.fn(),
  showInfo: jest.fn(),
  showQuickSuccess: jest.fn(),
  showCustom: jest.fn(),
}));

jest.mock("@/views/app/today/serverActions", () => ({
  createInternalReservation: jest.fn().mockResolvedValue({ success: true }),
  searchTutorsAction: jest.fn(),
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

// Track mock state so we can control it per test
let mockOnCreateNew: ((name: string) => void) | null = null;
let mockOnChange: ((t: { id: string; full_name: string; whatsapp: string; email: string } | null) => void) | null = null;
let mockValue: { id: string; full_name: string; whatsapp: string; email: string } | null = null;

jest.mock("@/components/tutors/TutorCombobox", () => ({
  TutorCombobox: ({
    onCreateNew,
    onChange,
    value,
  }: {
    onCreateNew: (name: string) => void;
    onChange: (t: { id: string; full_name: string; whatsapp: string; email: string } | null) => void;
    value: { id: string; full_name: string; whatsapp: string; email: string } | null;
  }) => {
    mockOnCreateNew = onCreateNew;
    mockOnChange = onChange;
    mockValue = value;
    return (
      <div>
        <button data-testid="trigger-create" onClick={() => onCreateNew("Maria Silva")}>
          Criar Maria Silva
        </button>
        <button data-testid="trigger-select" onClick={() => onChange({ id: "tutor-1", full_name: "Maria Silva", whatsapp: "11999999999", email: "maria@test.com" })}>
          Selecionar Tutor
        </button>
      </div>
    );
  },
}));

const defaultProps = {
  open: true,
  onOpenChange: () => undefined,
  hotel: { id: "hotel-1", is_published: true } as unknown as HotelRecord,
  wings: [{ id: "wing-1", name: "Ala Teste" }] as unknown as WingAvailabilityPayload[],
  availabilityStart: "2024-06-01",
  availabilityEnd: "2024-06-30",
  onCreated: () => undefined,
};

describe("NewReservationDrawer - Tutor Mode", () => {
  beforeEach(() => {
    mockOnCreateNew = null;
    mockOnChange = null;
    mockValue = null;
  });

  describe("initial search mode", () => {
    it("shows search mode label by default", () => {
      render(<NewReservationDrawer {...defaultProps} />);
      expect(screen.getByText("Buscar tutor existente")).toBeInTheDocument();
      expect(screen.queryByText("Novo tutor")).not.toBeInTheDocument();
    });
  });

  describe("create mode (inline)", () => {
    it("switches to create mode when TutorCombobox fires onCreateNew", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      fireEvent.click(screen.getByTestId("trigger-create"));

      expect(screen.getByText("Novo tutor")).toBeInTheDocument();
      expect(screen.getByText("← Voltar para busca")).toBeInTheDocument();
    });

    it("pre-fills tutor name when switching to create mode", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      fireEvent.click(screen.getByTestId("trigger-create"));

      const nameInput = screen.getByPlaceholderText("Nome do tutor");
      expect(nameInput).toHaveValue("Maria Silva");
    });

    it("shows create-mode fields (name, whatsapp, email)", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      fireEvent.click(screen.getByTestId("trigger-create"));

      expect(screen.getByPlaceholderText("Nome do tutor")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("WhatsApp (00) 00000-0000")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("E-mail (opcional)")).toBeInTheDocument();
    });

    it("returns to search mode when clicking 'Voltar para busca'", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      fireEvent.click(screen.getByTestId("trigger-create"));
      expect(screen.getByText("← Voltar para busca")).toBeInTheDocument();

      fireEvent.click(screen.getByText("← Voltar para busca"));

      expect(screen.getByText("Buscar tutor existente")).toBeInTheDocument();
      expect(screen.queryByText("Novo tutor")).not.toBeInTheDocument();
    });
  });

  describe("selected tutor display", () => {
    it("shows tutor summary card when a tutor is selected", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      fireEvent.click(screen.getByTestId("trigger-select"));

      expect(screen.getByText("Maria Silva")).toBeInTheDocument();
      expect(screen.getByText("11999999999")).toBeInTheDocument();
      expect(screen.getByText("Trocar")).toBeInTheDocument();
    });

    it("calls handleClearTutor when 'Trocar' button is clicked", () => {
      render(<NewReservationDrawer {...defaultProps} />);

      // Select tutor first
      fireEvent.click(screen.getByTestId("trigger-select"));
      expect(screen.getByText("Trocar")).toBeInTheDocument();

      // Click "Trocar" to clear
      fireEvent.click(screen.getByText("Trocar"));

      // After clearing, search mode should be shown
      expect(screen.getByText("Buscar tutor existente")).toBeInTheDocument();
    });
  });

  describe("reset on open", () => {
    it("resets tutor state when drawer is reopened", () => {
      const onOpenChange = jest.fn();
      const { rerender } = render(
        <NewReservationDrawer {...defaultProps} open onOpenChange={onOpenChange} />
      );

      // Enter create mode
      fireEvent.click(screen.getByTestId("trigger-create"));
      expect(screen.getByText("Novo tutor")).toBeInTheDocument();

      // Close drawer
      rerender(<NewReservationDrawer {...defaultProps} open={false} onOpenChange={onOpenChange} />);
      // Reopen drawer
      rerender(<NewReservationDrawer {...defaultProps} open={true} onOpenChange={onOpenChange} />);

      // Should be back in search mode
      expect(screen.getByText("Buscar tutor existente")).toBeInTheDocument();
    });
  });
});
