import { render, screen } from "@testing-library/react";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { HotelRecord } from "@/domains/hotels";
import type { WingAvailabilityPayload } from "@/domains/reservations";

const mockUseReservationSelection = jest.fn(() => ({
  species: "dog",
  setSpecies: jest.fn(),
  petCount: 3,
  setPetCount: jest.fn(),
  checkIn: "2024-06-01",
  setCheckIn: jest.fn(),
  checkOut: "2024-06-02",
  setCheckOut: jest.fn(),
  speciesOptions: ["dog"],
  allocation: { status: "success", assignments: [] },
  quote: null,
  validationMessage: null,
  wingsForSpecies: [],
  selectedWingId: null,
  setSelectedWingId: jest.fn(),
}));

jest.mock("@/hooks/useReservationSelection", () => ({
  useReservationSelection: () => mockUseReservationSelection(),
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
  createInternalReservation: jest.fn(),
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div>{children}</div> : null,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

jest.mock("@/components/tutors/TutorCombobox", () => ({
  TutorCombobox: () => <div data-testid="tutor-combobox" />,
}));

jest.mock("lucide-react", () => ({
  Loader2: () => <div data-testid="icon-loader" />,
  PawPrint: () => <div data-testid="icon-paw" />,
  Users: () => <div data-testid="icon-users" />,
  CalendarDays: () => <div data-testid="icon-calendar" />,
  AlertCircle: () => <div data-testid="icon-alert" />,
}));

describe("NewReservationDrawer – pet input labels (multiple pets)", () => {
  const defaultProps = {
    open: true,
    onOpenChange: jest.fn(),
    hotel: { id: "hotel-1" } as unknown as HotelRecord,
    wings: [{ id: "wing-1" } as unknown as WingAvailabilityPayload],
    availabilityStart: "2024-06-01",
    availabilityEnd: "2024-06-30",
    onCreated: jest.fn(),
  };

  it("renders a label and input for each pet with matching id/htmlFor", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    // Each pet input should be findable by its label text
    const pet1Input = screen.getByLabelText("Pet 1");
    const pet2Input = screen.getByLabelText("Pet 2");
    const pet3Input = screen.getByLabelText("Pet 3");

    expect(pet1Input).toBeInTheDocument();
    expect(pet2Input).toBeInTheDocument();
    expect(pet3Input).toBeInTheDocument();

    // Verify the label-input association through id/htmlFor
    expect(pet1Input).toHaveAttribute("id", "today-pet-name-0");
    expect(pet2Input).toHaveAttribute("id", "today-pet-name-1");
    expect(pet3Input).toHaveAttribute("id", "today-pet-name-2");

    // Labels should point to their respective inputs
    const label1 = screen.getByText("Pet 1").closest("label");
    const label2 = screen.getByText("Pet 2").closest("label");
    const label3 = screen.getByText("Pet 3").closest("label");

    expect(label1).toHaveAttribute("for", "today-pet-name-0");
    expect(label2).toHaveAttribute("for", "today-pet-name-1");
    expect(label3).toHaveAttribute("for", "today-pet-name-2");
  });

  it("renders exactly 3 pet inputs when petCount is 3", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    const petInputs = screen.getAllByLabelText(/^Pet \d+$/);
    expect(petInputs).toHaveLength(3);
  });

  it("uses placeholder as helper copy, not the accessible name", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    // All inputs share the same placeholder helper text
    const petInputs = screen.getAllByPlaceholderText("Nome do pet");
    expect(petInputs).toHaveLength(3);

    // But each has a distinct accessible name via label
    expect(screen.getByLabelText("Pet 1")).not.toBe(screen.getByLabelText("Pet 2"));
    expect(screen.getByLabelText("Pet 2")).not.toBe(screen.getByLabelText("Pet 3"));
  });

  it("updates labels and id/htmlFor associations when petCount changes dynamically", () => {
    const { rerender } = render(<NewReservationDrawer {...defaultProps} />);

    // Initially petCount=3 → 3 pet inputs
    expect(screen.getAllByLabelText(/^Pet \d+$/)).toHaveLength(3);
    expect(screen.getByLabelText("Pet 1")).toHaveAttribute("id", "today-pet-name-0");
    expect(screen.getByLabelText("Pet 3")).toHaveAttribute("id", "today-pet-name-2");

    // Simulate petCount changing from 3 → 1
    mockUseReservationSelection.mockReturnValue({
      species: "dog",
      setSpecies: jest.fn(),
      petCount: 1,
      setPetCount: jest.fn(),
      checkIn: "2024-06-01",
      setCheckIn: jest.fn(),
      checkOut: "2024-06-02",
      setCheckOut: jest.fn(),
      speciesOptions: ["dog"],
      allocation: { status: "success", assignments: [] },
      quote: null,
      validationMessage: null,
      wingsForSpecies: [],
      selectedWingId: null,
      setSelectedWingId: jest.fn(),
    });
    rerender(<NewReservationDrawer {...defaultProps} />);

    // Only 1 pet input should remain
    expect(screen.getAllByLabelText(/^Pet \d+$/)).toHaveLength(1);
    expect(screen.getByLabelText("Pet 1")).toHaveAttribute("id", "today-pet-name-0");
    // "Pet 2" and "Pet 3" should no longer exist
    expect(screen.queryByLabelText("Pet 2")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Pet 3")).not.toBeInTheDocument();

    // Now simulate petCount going from 1 → 5
    mockUseReservationSelection.mockReturnValue({
      species: "dog",
      setSpecies: jest.fn(),
      petCount: 5,
      setPetCount: jest.fn(),
      checkIn: "2024-06-01",
      setCheckIn: jest.fn(),
      checkOut: "2024-06-02",
      setCheckOut: jest.fn(),
      speciesOptions: ["dog"],
      allocation: { status: "success", assignments: [] },
      quote: null,
      validationMessage: null,
      wingsForSpecies: [],
      selectedWingId: null,
      setSelectedWingId: jest.fn(),
    });
    rerender(<NewReservationDrawer {...defaultProps} />);

    // 5 pet inputs with correct sequential labels and ids
    const allPetInputs = screen.getAllByLabelText(/^Pet \d+$/);
    expect(allPetInputs).toHaveLength(5);

    for (let i = 0; i < 5; i++) {
      const input = screen.getByLabelText(`Pet ${i + 1}`);
      expect(input).toHaveAttribute("id", `today-pet-name-${i}`);

      const label = screen.getByText(`Pet ${i + 1}`).closest("label");
      expect(label).toHaveAttribute("for", `today-pet-name-${i}`);
    }
  });
});
