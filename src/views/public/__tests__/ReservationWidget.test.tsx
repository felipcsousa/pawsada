import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ReservationWidget from "@/views/public/ReservationWidget";
import type { WingAvailabilityPayload } from "@/domains/reservations";

const mockSetSelectedWingId = jest.fn();
const mockUseReservationSelection = jest.fn(() => ({
  species: "dog",
  setSpecies: jest.fn(),
  petCount: 1,
  setPetCount: jest.fn(),
  checkIn: "2024-06-10",
  setCheckIn: jest.fn(),
  checkOut: "2024-06-12",
  setCheckOut: jest.fn(),
  speciesOptions: ["dog"],
  allocation: {
    status: "success",
    assignments: [
      {
        wing: { id: "wing-1", name: "Ala Jardim" },
        petCount: 1,
      },
    ],
  },
  quote: { totalAmount: 300, totalNights: 2, allocationCount: 1 },
  validationMessage: null,
  selectedWingId: "wing-1",
  setSelectedWingId: mockSetSelectedWingId,
  wingsForSpecies: [{ id: "wing-1", name: "Ala Jardim" }],
}));

jest.mock("@/hooks/useReservationSelection", () => ({
  useReservationSelection: () => mockUseReservationSelection(),
}));

jest.mock("@/lib/feedback", () => ({
  showError: jest.fn(),
  showCustom: jest.fn(),
  DURATIONS: { quick: 2500, default: 4000, long: 6000, extended: 8000 },
}));

const mockUseIsMobile = jest.fn(() => false);

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}));

jest.mock("@/views/public/serverActions", () => ({
  submitReservationRequest: jest.fn().mockResolvedValue({ success: true }),
}));

jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open?: boolean }) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/ui/drawer", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const R = require("react");
  const Ctx = R.createContext({ open: false, onOpen: () => {} });
  return {
    Drawer: ({ children, open: controlledOpen, onOpenChange }: { children: React.ReactNode; open?: boolean; onOpenChange?: (v: boolean) => void }) => {
      const [internalOpen, setInternalOpen] = R.useState(false);
      const controlled = controlledOpen !== undefined;
      const open = controlled ? controlledOpen : internalOpen;
      const onOpen = controlled ? () => onOpenChange?.(true) : () => setInternalOpen(true);
      return R.createElement(Ctx.Provider, { value: { open, onOpen } }, children);
    },
    DrawerTrigger: ({ children }: { children: React.ReactNode }) => {
      const { onOpen } = R.useContext(Ctx);
      return R.createElement("div", { onClick: onOpen }, children);
    },
    DrawerContent: ({ children }: { children: React.ReactNode }) => {
      const { open } = R.useContext(Ctx);
      return open ? R.createElement("div", null, children) : null;
    },
    DrawerHeader: ({ children }: { children: React.ReactNode }) => R.createElement("div", null, children),
    DrawerFooter: ({ children }: { children: React.ReactNode }) => R.createElement("div", null, children),
    DrawerTitle: ({ children }: { children: React.ReactNode }) => R.createElement("h2", null, children),
    DrawerDescription: ({ children }: { children: React.ReactNode }) => R.createElement("div", null, children),
  };
});

describe("ReservationWidget", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIsMobile.mockReturnValue(false);
    mockUseReservationSelection.mockImplementation(() => ({
      species: "dog",
      setSpecies: jest.fn(),
      petCount: 1,
      setPetCount: jest.fn(),
      checkIn: "2024-06-10",
      setCheckIn: jest.fn(),
      checkOut: "2024-06-12",
      setCheckOut: jest.fn(),
      speciesOptions: ["dog"],
      allocation: {
        status: "success",
        assignments: [
          {
            wing: { id: "wing-1", name: "Ala Jardim" },
            petCount: 1,
          },
        ],
      },
      quote: { totalAmount: 300, totalNights: 2, allocationCount: 1 },
      validationMessage: null,
      selectedWingId: "wing-1",
      setSelectedWingId: mockSetSelectedWingId,
      wingsForSpecies: [{ id: "wing-1", name: "Ala Jardim" }],
    }));
  });

  it("shows neutral area-selection guidance instead of an initial red validation message", () => {
    mockUseReservationSelection.mockImplementation(() => ({
      species: "cat",
      setSpecies: jest.fn(),
      petCount: 1,
      setPetCount: jest.fn(),
      checkIn: "2024-06-10",
      setCheckIn: jest.fn(),
      checkOut: "2024-06-12",
      setCheckOut: jest.fn(),
      speciesOptions: ["cat"],
      allocation: { status: "unavailable", reason: "WING_SELECTION_REQUIRED" },
      quote: null,
      validationMessage: "Selecione uma ala para continuar.",
      selectedWingId: null,
      setSelectedWingId: mockSetSelectedWingId,
      wingsForSpecies: [
        { id: "wing-1", name: "Box 1", pricing_strategy: "base_plus_pet", base_daily_rate: 70 },
        { id: "wing-2", name: "Loft 2", pricing_strategy: "base_plus_pet", base_daily_rate: 75 },
      ],
    }));

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Box 1" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    expect(screen.queryByText("Selecione uma ala para continuar.")).not.toBeInTheDocument();
    expect(screen.getAllByText("Escolha uma área para ver o total estimado.").length).toBeGreaterThan(0);
  });

  it("submits reservation request after completing the form", async () => {
    const { submitReservationRequest } = jest.requireMock("@/views/public/serverActions");

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    const submitButtons = screen.getAllByRole("button", { name: /Solicitar Reserva/i });
    fireEvent.click(submitButtons[0]);

    fireEvent.change(screen.getByPlaceholderText("Ex: Luna"), { target: { value: "Rex" } });
    const continueButtons = screen.getAllByRole("button", { name: /Continuar/i });
    fireEvent.click(continueButtons[continueButtons.length - 1]);

    fireEvent.change(screen.getByLabelText(/Nome completo/i), { target: { value: "João" } });
    fireEvent.change(screen.getByLabelText(/WhatsApp/i), { target: { value: "11988887777" } });

    fireEvent.click(screen.getByRole("button", { name: /Enviar solicitação/i }));

    await waitFor(() => {
      expect(submitReservationRequest).toHaveBeenCalledWith(expect.objectContaining({ slug: "hotel-demo" }));
    });
  });

  it("masks WhatsApp, submits only digits, and keeps success feedback inside the modal", async () => {
    const { submitReservationRequest } = jest.requireMock("@/views/public/serverActions");

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Solicitar Reserva/i })[0]);
    fireEvent.change(screen.getByPlaceholderText("Ex: Luna"), { target: { value: "Rex" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Continuar/i }).at(-1)!);

    fireEvent.change(screen.getByLabelText(/Nome completo/i), { target: { value: "João" } });
    const whatsappInput = screen.getByLabelText(/WhatsApp/i);
    fireEvent.change(whatsappInput, { target: { value: "11988887777" } });

    expect(whatsappInput).toHaveValue("(11) 98888-7777");

    fireEvent.click(screen.getByRole("button", { name: /Enviar solicitação/i }));

    await waitFor(() => {
      expect(submitReservationRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          tutorWhatsapp: "11988887777",
        }),
      );
    });

    expect(await screen.findByRole("heading", { name: /Solicitação enviada/i })).toBeInTheDocument();
    expect(screen.getByText(/A reserva ainda não está confirmada/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Fechar/i }));

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: /Solicitação enviada/i })).not.toBeInTheDocument();
    });
  });

  it("opens the reservation details dialog after valid availability", async () => {
    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    // The desktop "Solicitar Reserva" button should be present and enabled
    const submitButtons = screen.getAllByRole("button", { name: /Solicitar Reserva/i });
    expect(submitButtons.length).toBeGreaterThan(0);

    // Click to open the details dialog
    fireEvent.click(submitButtons[0]);

    // The dialog should now be open with the confirmation heading
    expect(await screen.findByRole("heading", { name: /Confirmar solicitação/i })).toBeInTheDocument();
    // Dialog content should include date summary and pet form
    expect(screen.getByPlaceholderText("Ex: Luna")).toBeInTheDocument();
  });

  it("keeps the form open when submission fails", async () => {
    const { submitReservationRequest } = jest.requireMock("@/views/public/serverActions");
    submitReservationRequest.mockRejectedValueOnce(new Error("Falha temporária"));

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Solicitar Reserva/i })[0]);
    fireEvent.change(screen.getByPlaceholderText("Ex: Luna"), { target: { value: "Rex" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Continuar/i }).at(-1)!);
    fireEvent.change(screen.getByLabelText(/Nome completo/i), { target: { value: "João" } });
    fireEvent.change(screen.getByLabelText(/WhatsApp/i), { target: { value: "11988887777" } });

    fireEvent.click(screen.getByRole("button", { name: /Enviar solicitação/i }));

    await waitFor(() => {
      expect(submitReservationRequest).toHaveBeenCalled();
    });

    expect(screen.queryByRole("heading", { name: /Solicitação enviada/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enviar solicitação/i })).toBeInTheDocument();
  });

  it("renders mobile sticky CTA that opens drawer on click", () => {
    mockUseIsMobile.mockReturnValue(true);

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    // Mobile sticky bar trigger should be present
    const triggerButtons = screen.getAllByRole("button", { name: /Solicitar reserva/i });
    expect(triggerButtons.length).toBeGreaterThan(0);

    // Drawer content should NOT be visible before clicking the trigger
    expect(screen.queryByText("Configurar solicitação")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Continuar/i })).not.toBeInTheDocument();

    // Click the sticky CTA trigger (last button = mobile trigger) to open the drawer
    fireEvent.click(triggerButtons[triggerButtons.length - 1]);

    // Now the drawer content should be visible
    expect(screen.getByText("Configurar solicitação")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continuar/i })).toBeInTheDocument();
  });

  it("opens details dialog from mobile sticky CTA through drawer Continuar", async () => {
    mockUseIsMobile.mockReturnValue(true);

    render(
      <ReservationWidget
        slug="hotel-demo"
        wings={[{ id: "wing-1", name: "Ala Jardim" } as unknown as WingAvailabilityPayload]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
      />,
    );

    // Open the drawer by clicking the sticky CTA trigger
    const triggerButtons = screen.getAllByRole("button", { name: /Solicitar reserva/i });
    fireEvent.click(triggerButtons[triggerButtons.length - 1]);

    // Click "Continuar" inside the drawer to trigger the details dialog
    fireEvent.click(screen.getByRole("button", { name: /Continuar/i }));

    // The details dialog should now be open
    expect(await screen.findByRole("heading", { name: /Confirmar solicitação/i })).toBeInTheDocument();
  });
});
