import { render, screen, fireEvent } from "@testing-library/react";
import { NewReservationDrawer } from "../NewReservationDrawer";

// Mock dependencies
jest.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

jest.mock("@/lib/feedback", () => ({
  showSuccess: jest.fn(),
  showError: jest.fn(),
  showWarning: jest.fn(),
  showInfo: jest.fn(),
  showQuickSuccess: jest.fn(),
  showCustom: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

// Mock server actions
jest.mock("../serverActions", () => ({
  createInternalReservation: jest.fn(),
  searchTutorsAction: jest.fn(),
}));

describe("NewReservationDrawer Accessibility", () => {
  const defaultProps = {
    open: true,
    onOpenChange: jest.fn(),
    hotel: { id: "hotel-1", name: "Hotel Teste" } as any,
    wings: [
      {
        id: "wing-1",
        name: "Ala Cães",
        pricing_strategy: "per_pet",
        price_per_pet: 50,
        capacity_control: true,
        allowed_species: ["dog"],
        availability: [],
      },
      {
        id: "wing-2",
        name: "Ala Gatos",
        pricing_strategy: "per_pet",
        price_per_pet: 40,
        capacity_control: true,
        allowed_species: ["cat"],
        availability: [],
      },
    ] as any[],
    availabilityStart: "2024-01-01",
    availabilityEnd: "2024-12-31",
    onCreated: jest.fn(),
  };

  it("renders pet count buttons with accessible labels", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    // We need to look for buttons by aria-label directly, which proves they exist and have the label.
    // The previous test failed because it couldn't find "Diminuir quantidade", which was likely "Diminuir quantidade de pets" in the updated component.
    // Checking the file content, it is "Diminuir quantidade de pets" and "Aumentar quantidade de pets".
    expect(screen.getByLabelText("Diminuir quantidade de pets")).toBeInTheDocument();
    expect(screen.getByLabelText("Aumentar quantidade de pets")).toBeInTheDocument();
  });

  it("renders species buttons with aria-pressed state", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    const dogButton = screen.getByText("Cães").closest("button");
    const catButton = screen.getByText("Gatos").closest("button");

    expect(dogButton).toHaveAttribute("aria-pressed");
    expect(catButton).toHaveAttribute("aria-pressed");
  });

  it("renders wing selection buttons with aria-pressed state", async () => {
     render(<NewReservationDrawer {...defaultProps} />);

     // There might be multiple elements with the text (e.g. in the summary list),
     // so we find the one that is part of the selection button.
     const wings1 = screen.getAllByText("Ala Cães");
     const wingButton1 = wings1.find(el => el.closest("button")?.getAttribute("aria-pressed") !== null)?.closest("button");

     expect(wingButton1).toBeInTheDocument();
     expect(wingButton1).toHaveAttribute("aria-pressed");

     // Switch to cats to see Ala Gatos
     const catButton = screen.getByText("Gatos").closest("button");
     if (catButton) {
        fireEvent.click(catButton);
     }
  });

  it("adds keyboard focus styles and hides +/- symbols from screen readers", () => {
    render(<NewReservationDrawer {...defaultProps} />);

    const dogButton = screen
      .getAllByRole("button", { name: /Cães/i })
      .find((button) => button.getAttribute("aria-pressed") === "true");

    expect(dogButton).toBeInTheDocument();
    expect(dogButton.className).toContain("focus-visible:ring-2");

    const decreaseButton = screen.getByRole("button", {
      name: "Diminuir quantidade de pets",
    });
    const increaseButton = screen.getByRole("button", {
      name: "Aumentar quantidade de pets",
    });

    expect(decreaseButton.className).toContain("focus-visible:ring-2");
    expect(decreaseButton.className).toContain("rounded-l-full");
    expect(increaseButton.className).toContain("focus-visible:ring-2");
    expect(increaseButton.className).toContain("rounded-r-full");

    const decreaseSymbol = decreaseButton.querySelector("span[aria-hidden='true']");
    const increaseSymbol = increaseButton.querySelector("span[aria-hidden='true']");

    expect(decreaseSymbol).toBeInTheDocument();
    expect(increaseSymbol).toBeInTheDocument();
    expect(decreaseSymbol).toHaveTextContent("-");
    expect(increaseSymbol).toHaveTextContent("+");

    const wings1 = screen.getAllByText("Ala Cães");
    const wingButton = wings1
      .find((el) => el.closest("button")?.getAttribute("aria-pressed") !== null)
      ?.closest("button");

    expect(wingButton).toBeInTheDocument();
    expect(wingButton?.className).toContain("focus-visible:ring-2");
  });
});
