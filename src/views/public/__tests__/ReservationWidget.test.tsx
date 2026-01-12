import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ReservationWidget from "@/views/public/ReservationWidget";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

jest.mock("@/hooks/useReservationSelection", () => ({
  useReservationSelection: () => ({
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
    wingsForSpecies: [{ id: "wing-1", name: "Ala Jardim" }],
  }),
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
  Dialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("ReservationWidget", () => {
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
    fireEvent.change(screen.getByPlaceholderText("(00) 00000-0000"), { target: { value: "11988887777" } });

    fireEvent.click(screen.getByRole("button", { name: /Enviar solicitação/i }));

    await waitFor(() => {
      expect(submitReservationRequest).toHaveBeenCalledWith(expect.objectContaining({ slug: "hotel-demo" }));
    });
  });
});
