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

        // Should find at least one input (or two if we consider mobile/desktop variants)
        const inputs = screen.getAllByPlaceholderText("Buscar tutor ou pet...");
        expect(inputs.length).toBeGreaterThanOrEqual(1);

        inputs.forEach(input => {
             expect(input).toHaveAttribute("aria-label", "Buscar reservas por tutor ou pet");
        });
    });

    it("renders search icon with aria-hidden", () => {
        render(<ReservationFilterSection {...defaultProps} />);

        const icons = screen.getAllByTestId("search-icon");
        expect(icons.length).toBeGreaterThanOrEqual(1);

        icons.forEach(icon => {
            expect(icon).toHaveAttribute("aria-hidden", "true");
        });
    });

    it("shows clear button when there is text and clears it on click", () => {
        const onSearchChange = jest.fn();
        render(<ReservationFilterSection {...defaultProps} searchTerm="Max" onSearchChange={onSearchChange} />);

        const inputs = screen.getAllByPlaceholderText("Buscar tutor ou pet...") as HTMLInputElement[];
        // Test interaction on the first input found (e.g. mobile or desktop)
        const input = inputs[0];

        // Simulate user typing (though here we passed it via props, the component uses internal state initialized from props)
        fireEvent.change(input, { target: { value: "Max" } });

        // Clear button should be visible
        const clearButtons = screen.getAllByLabelText("Limpar busca");
        expect(clearButtons.length).toBeGreaterThanOrEqual(1);

        fireEvent.click(clearButtons[0]);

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
        const inputs = screen.getAllByPlaceholderText("Buscar tutor ou pet...");
        inputs.forEach(input => {
            expect(input).toHaveAttribute("type", "search");
        });
    });

    it("keeps a 44px mobile search input hit area", () => {
        render(<ReservationFilterSection {...defaultProps} />);

        const inputs = screen.getAllByPlaceholderText("Buscar tutor ou pet...");
        expect(inputs.some((input) => input.className.includes("h-11"))).toBe(true);
    });
});
