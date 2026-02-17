import { render, screen } from "@testing-library/react";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { HotelRecord } from "@/lib/supabase/hotels";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

// Mocks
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
    speciesOptions: ["dog", "cat"],
    allocation: { status: "success", assignments: [] },
    quote: null,
    validationMessage: null,
    wingsForSpecies: [
      { id: "wing-1", name: "Ala Teste", pricing_strategy: "per_pet", price_per_pet: 50 },
    ],
    selectedWingId: "wing-1",
    setSelectedWingId: jest.fn(),
  }),
}));

jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: jest.fn() }),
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
  Sheet: ({ children, open }: { children: React.ReactNode, open: boolean }) => open ? <div>{children}</div> : null,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// Mock useIsMobile to false to test Desktop/Sheet view
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

jest.mock("@/components/tutors/TutorCombobox", () => ({
  TutorCombobox: () => <div data-testid="tutor-combobox" />,
}));

// Mock Lucide icons
jest.mock("lucide-react", () => ({
  Loader2: () => <div data-testid="icon-loader" />,
  PawPrint: () => <div data-testid="icon-paw" />,
  Users: () => <div data-testid="icon-users" />,
  CalendarDays: () => <div data-testid="icon-calendar" />,
  AlertCircle: () => <div data-testid="icon-alert" />,
}));

describe("NewReservationDrawer Accessibility", () => {
  it("renders accessible controls for pet count and selection", () => {
    render(
      <NewReservationDrawer
        open={true}
        onOpenChange={() => {}}
        hotel={{ id: "hotel-1" } as HotelRecord}
        wings={[{ id: "wing-1" } as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
        onCreated={() => {}}
      />
    );

    // This should FAIL initially because aria-labels are missing
    // We try to find by accessible name which won't exist for the icon-only buttons
    expect(screen.getByRole("button", { name: "Diminuir quantidade" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toBeInTheDocument();

    // Check species buttons have aria-pressed
    // Since species="dog" in mock, "Cães" button should be pressed
    // We might need to adjust the query if I add aria-label to species buttons too
    const dogButton = screen.getByRole("button", { name: /Cães/ });
    expect(dogButton).toHaveAttribute("aria-pressed", "true");

    const catButton = screen.getByRole("button", { name: /Gatos/ });
    expect(catButton).toHaveAttribute("aria-pressed", "false");

    // Check wing selection
    const wingButton = screen.getByRole("button", { name: /Ala Teste/ });
    expect(wingButton).toHaveAttribute("aria-pressed", "true");
  });
});
