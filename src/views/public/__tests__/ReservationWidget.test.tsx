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

jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: jest.fn() }),
}));

jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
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

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children, open }: { children: React.ReactNode; open?: boolean }) => (open === false ? null : <div>{children}</div>),
  DrawerTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("ReservationWidget", () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
});
