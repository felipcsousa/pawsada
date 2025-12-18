import { useReservationSelection } from "@/hooks/useReservationSelection";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

const { render, screen, fireEvent, waitFor, act } = require("@testing-library/react");

// Mocks
jest.mock("@/hooks/useReservationSelection");
const submitRequestMock = jest.fn();
jest.mock("../../../../app/hotel/[slug]/actions", () => ({
    __esModule: true,
    submitReservationRequest: submitRequestMock,
}));
jest.mock("@/hooks/use-toast", () => ({
    __esModule: true,
    useToast: jest.fn(() => ({ toast: jest.fn() })),
}));
jest.mock("@/hooks/use-mobile", () => ({
    __esModule: true,
    useIsMobile: jest.fn(() => false),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { default: ReservationWidget } = require("../ReservationWidget");

// Fix for Drawer/Dialog issues in jsdom
jest.mock("@/components/ui/dialog", () => ({
    Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
    DialogContent: ({ children }: any) => <div>{children}</div>,
    DialogHeader: ({ children }: any) => <div>{children}</div>,
    DialogTitle: ({ children }: any) => <div>{children}</div>,
    DialogDescription: ({ children }: any) => <div>{children}</div>,
    DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

jest.mock("@/components/ui/drawer", () => ({
    Drawer: ({ children }: any) => <div>{children}</div>,
    DrawerTrigger: ({ children }: any) => <div>{children}</div>,
    DrawerContent: ({ children }: any) => <div data-testid="drawer-content">{children}</div>,
    DrawerHeader: ({ children }: any) => <div>{children}</div>,
    DrawerTitle: ({ children }: any) => <div>{children}</div>,
    DrawerDescription: ({ children }: any) => <div>{children}</div>,
    DrawerFooter: ({ children }: any) => <div>{children}</div>,
}));

describe("ReservationWidget", () => {
    const mockWings = [{ id: "wing-1", name: "Ala 1", allowed_species: ["dog"] }] as any;
    const mockSlug = "hotel-teste";

    const defaultSelectionReturn = {
        species: "dog",
        setSpecies: jest.fn(),
        petCount: 1,
        setPetCount: jest.fn(),
        checkIn: "2023-12-01",
        setCheckIn: jest.fn(),
        checkOut: "2023-12-02",
        setCheckOut: jest.fn(),
        speciesOptions: ["dog"],
        allocation: { status: "success", assignments: [{ wing: mockWings[0], petCount: 1 }] },
        quote: { totalAmount: 100, totalNights: 1, allocationCount: 1 },
        validationMessage: null,
    };

    beforeEach(() => {
        jest.clearAllMocks();
        (useIsMobile as jest.Mock).mockReturnValue(false); // Desktop default
        (useReservationSelection as jest.Mock).mockReturnValue(defaultSelectionReturn);
    });

    it("renders correctly on desktop", () => {
        render(
            <ReservationWidget
                slug={mockSlug}
                wings={mockWings}
                availabilityStart="2023-12-01"
                availabilityEnd="2023-12-31"
            />
        );

        expect(screen.getAllByText(/R\$ 100,00/)[0]).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: /Solicitar Reserva/i })[0]).toBeInTheDocument();
    });

    it("opens the dialog when clicking 'Solicitar Reserva'", () => {
        render(
            <ReservationWidget
                slug={mockSlug}
                wings={mockWings}
                availabilityStart="2023-12-01"
                availabilityEnd="2023-12-31"
            />
        );

        fireEvent.click(screen.getByRole("button", { name: /Solicitar Reserva/i }));
        expect(screen.getByTestId("dialog")).toBeInTheDocument();
        expect(screen.getByText(/Confirmar solicitação/i)).toBeInTheDocument();
    });

    it("advances in the dialog steps and submits", async () => {
        submitRequestMock.mockResolvedValue({ success: true });

        render(
            <ReservationWidget
                slug={mockSlug}
                wings={mockWings}
                availabilityStart="2023-12-01"
                availabilityEnd="2023-12-31"
            />
        );

        // Open Dialog (Desktop version)
        const submitBtn = screen.getAllByRole("button", { name: /Solicitar Reserva/i })[0];
        fireEvent.click(submitBtn);

        // Step 1: Pets
        const petNameInput = screen.getByPlaceholderText(/Ex: Luna/i);
        await act(async () => {
            fireEvent.change(petNameInput, { target: { value: "Luna" } });
        });

        // There are two "Continuar" buttons
        const continuars = screen.getAllByRole("button", { name: /Continuar/i });

        await act(async () => {
            fireEvent.click(continuars[continuars.length - 1]);
        });

        // Step 2: Tutor
        await waitFor(() => {
            const tutorInput = screen.queryByPlaceholderText(/Como você gostaria de ser chamado\?/i);
            expect(tutorInput).not.toBeNull();
        }, { timeout: 5000 });

        const tutorInput = screen.getByPlaceholderText(/Como você gostaria de ser chamado\?/i);
        const whatsappInput = screen.getByPlaceholderText(/\(00\) 00000-0000/i);

        await act(async () => {
            fireEvent.change(tutorInput, { target: { value: "John Doe" } });
            fireEvent.change(whatsappInput, { target: { value: "11999999999" } });
        });

        const sends = screen.getAllByRole("button", { name: /Enviar solicitação/i });
        await act(async () => {
            fireEvent.click(sends[sends.length - 1]);
        });

        await waitFor(() => {
            expect(submitRequestMock).toHaveBeenCalledWith(expect.objectContaining({
                tutorName: "John Doe",
                petCount: 1,
            }));
        });
    });

    it("shows an error message when allocation is unavailable", () => {
        const { toast } = useToast() as any;
        (useReservationSelection as jest.Mock).mockReturnValue({
            ...defaultSelectionReturn,
            allocation: { status: "unavailable", reason: "EXCEEDS_CAPACITY" },
            validationMessage: "Capacidade excedida",
            quote: null,
        });

        render(
            <ReservationWidget
                slug={mockSlug}
                wings={mockWings}
                availabilityStart="2023-12-01"
                availabilityEnd="2023-12-31"
            />
        );

        const submitBtn = screen.getAllByRole("button", { name: /Solicitar Reserva/i })[0];
        expect(submitBtn).toBeDisabled();
        expect(screen.getAllByText(/Capacidade excedida/i).length).toBeGreaterThan(0);
    });
});
