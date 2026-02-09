import { render, screen, fireEvent } from "@testing-library/react";
import { ReservationFilterSection } from "../ReservationFilterSection";
import { ReservationFilterKey } from "../types";

// Mock icons to verify props
jest.mock("lucide-react", () => ({
    Search: (props: Record<string, unknown>) => <svg data-testid="search-icon" {...props} />,
    X: (props: Record<string, unknown>) => <svg data-testid="clear-icon" {...props} />,
    Filter: () => <div />,
}));

describe("ReservationFilterSection", () => {
    const defaultProps = {
        currentFilter: "all" as ReservationFilterKey,
        onFilterChange: jest.fn(),
        counts: {
            all: 10,
            pending: 2,
            contacted: 3,
            confirmed: 4,
            closed: 1,
        },
        searchTerm: "",
        onSearchChange: jest.fn(),
    };

    it("renders search input with accessible label", () => {
        render(<ReservationFilterSection {...defaultProps} />);

        const input = screen.getByPlaceholderText("Buscar tutor ou pet...");
        expect(input).toBeInTheDocument();
        // This expectation will fail initially, which is what we want
        expect(input).toHaveAttribute("aria-label", "Buscar reservas por tutor ou pet");
    });

    it("renders search icon with aria-hidden", () => {
        render(<ReservationFilterSection {...defaultProps} />);

        const icon = screen.getByTestId("search-icon");
        expect(icon).toBeInTheDocument();
        // This expectation will fail initially
        expect(icon).toHaveAttribute("aria-hidden", "true");
    });

    it("shows clear button when there is text and clears it on click", () => {
        const onSearchChange = jest.fn();
        render(<ReservationFilterSection {...defaultProps} searchTerm="Max" onSearchChange={onSearchChange} />);

        const input = screen.getByPlaceholderText("Buscar tutor ou pet...") as HTMLInputElement;

        // Simulate user typing (though here we passed it via props, the component uses internal state initialized from props)
        fireEvent.change(input, { target: { value: "Max" } });

        // Clear button should be visible (this will fail initially as it's not implemented)
        const clearButton = screen.getByLabelText("Limpar busca");
        expect(clearButton).toBeInTheDocument();

        fireEvent.click(clearButton);

        expect(input.value).toBe("");
        expect(document.activeElement).toBe(input);
    });

    it("indicates active filter with aria-pressed", () => {
        render(<ReservationFilterSection {...defaultProps} currentFilter="confirmed" />);

        const confirmedButtons = screen.getAllByRole("button", { name: /Confirmados/i });
        expect(confirmedButtons).toHaveLength(2);
        confirmedButtons.forEach((button) => {
            expect(button).toHaveAttribute("aria-pressed", "true");
        });

        const allButtons = screen.getAllByRole("button", { name: /Todos/i });
        expect(allButtons).toHaveLength(2);
        allButtons.forEach((button) => {
            expect(button).toHaveAttribute("aria-pressed", "false");
        });
    });

    it("renders search input with type='search'", () => {
        render(<ReservationFilterSection {...defaultProps} />);
        const input = screen.getByPlaceholderText("Buscar tutor ou pet...");
        expect(input).toHaveAttribute("type", "search");
    });
});
