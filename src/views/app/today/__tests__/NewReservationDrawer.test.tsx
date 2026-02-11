import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { HotelRecord } from "@/lib/supabase/hotels";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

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

jest.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: jest.fn() }),
}));

jest.mock("@/views/app/today/serverActions", () => ({
  createInternalReservation: jest.fn().mockResolvedValue({ success: true }),
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/tutors/TutorCombobox", () => ({
  TutorCombobox: ({ onCreateNew }: { onCreateNew: (name: string) => void }) => (
    <button onClick={() => onCreateNew("Maria")}>Criar Maria</button>
  ),
}));

describe("NewReservationDrawer", () => {
  it("submits reservation payload when form is valid", async () => {
    const { createInternalReservation } = jest.requireMock("@/views/app/today/serverActions");
    expect(createInternalReservation).toBeDefined();

    render(
      <NewReservationDrawer
        open
        onOpenChange={() => undefined}
        hotel={{ id: "hotel-1", is_published: true } as unknown as HotelRecord}
        wings={[
          {
            id: "wing-1",
            name: "Ala Teste",
          } as unknown as WingAvailabilityPayload,
        ]}
        availabilityStart="2024-06-01"
        availabilityEnd="2024-06-30"
        onCreated={() => undefined}
      />,
    );

    // Switch to create mode by clicking our mock button
    fireEvent.click(screen.getByText("Criar Maria"));

    // Now fields should optionally be pre-filled or we fill them. 
    // The handleCreateNewTutor sets name to "Maria".
    // We still need to fill whatsapp.

    // fireEvent.change(screen.getByPlaceholderText("Nome do pet 1"), { target: { value: "Rex" } });
    const petInputs = screen.getAllByPlaceholderText(/Nome do pet/i);
    fireEvent.change(petInputs[0], { target: { value: "Rex" } });

    fireEvent.change(screen.getByPlaceholderText("WhatsApp (00) 00000-0000"), { target: { value: "11999990000" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Criar reserva/i }));
    });

    await waitFor(() => {
      expect(createInternalReservation).toHaveBeenCalled();
    });
  });
});
