
import { fireEvent, render, screen } from "@testing-library/react";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { HotelRecord } from "@/domains/hotels";
import type { WingAvailabilityPayload } from "@/domains/reservations";

// Mock server actions
jest.mock("@/views/app/today/serverActions", () => ({
    createInternalReservation: jest.fn().mockResolvedValue({ success: true }),
}));

// Mock hooks
const parsedCheckIn = "2024-06-01";
const parsedCheckOut = "2024-06-02";

jest.mock("@/hooks/useReservationSelection", () => ({
    useReservationSelection: ({ requireExplicitSelection }: { requireExplicitSelection: boolean }) => ({
        species: "dog",
        setSpecies: jest.fn(),
        petCount: 1,
        setPetCount: jest.fn(),
        checkIn: parsedCheckIn,
        setCheckIn: jest.fn(),
        checkOut: parsedCheckOut,
        setCheckOut: jest.fn(),
        speciesOptions: ["dog"],
        allocation: {
            status: requireExplicitSelection ? "unavailable" : "success",
            assignments: requireExplicitSelection ? [] : [
                {
                    wing: { id: "wing-1", name: "Ala Simplificada" },
                    petCount: 1,
                },
            ],
        },
        quote: { totalAmount: 100, totalNights: 1, allocationCount: 1 },
        validationMessage: requireExplicitSelection ? "Selecione uma ala" : null,
        selectedWingId: null,
        setSelectedWingId: jest.fn(),
        wingsForSpecies: [
            { id: "wing-1", name: "Ala Simplificada", pricing_strategy: "per_pet", price_per_pet: 50, capacity_control: false }
        ],
    }),
}));

jest.mock("@/lib/feedback", () => ({
    useToast: () => ({ toast: jest.fn() }),
    showSuccess: jest.fn(),
    showError: jest.fn(),
    showQuickSuccess: jest.fn(),
    showCustom: jest.fn(),
}));

jest.mock("@/components/ui/drawer", () => ({
    Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DrawerDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DrawerFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("NewReservationDrawer - Simplified Mode", () => {
    it("renders wing selector when wing has capacity_control=false", () => {
        const simplifiedWing = {
            id: "wing-1",
            name: "Ala Simplificada",
            capacity_control: false,
            pricing_strategy: "per_pet",
            price_per_pet: 50
        } as unknown as WingAvailabilityPayload;

        render(
            <NewReservationDrawer
                open
                onOpenChange={() => undefined}
                hotel={{ id: "hotel-1", is_published: true } as unknown as HotelRecord}
                wings={[simplifiedWing]}
                availabilityStart="2024-06-01"
                availabilityEnd="2024-06-30"
                onCreated={() => undefined}
            />,
        );

        // Should receive the wing selector
        expect(screen.getByText("Área de hospedagem")).toBeDefined();
        expect(screen.getByText("Ala Simplificada")).toBeDefined();
        expect(screen.getByText("Simplificado")).toBeDefined();
    });
});
