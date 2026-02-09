import { render, screen, fireEvent } from "@testing-library/react";
import Navbar from "../Navbar";

// Mock resize observer and matchMedia are already in setup.ts
// But we need to mock requestAnimationFrame for the scroll effect in Navbar
beforeAll(() => {
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cb(0 as any);
    return 0;
  });
});

afterAll(() => {
  jest.restoreAllMocks();
});

describe("Navbar", () => {
  it("renders a skip to content link", () => {
    render(<Navbar />);

    const skipLink = screen.getByRole("link", { name: /pular para o conteúdo/i });
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveAttribute("href", "#main-content");

    // Check if it has the correct class for screen readers
    expect(skipLink).toHaveClass("sr-only");
    expect(skipLink).toHaveClass("focus:not-sr-only");
  });

  it("toggles mobile menu aria attributes correctly", () => {
    render(<Navbar />);

    // Initially closed
    const menuButton = screen.getByRole("button", { name: /abrir menu/i });
    expect(menuButton).toBeInTheDocument();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menuButton).toHaveAttribute("aria-controls", "mobile-menu");

    // Check that we only have desktop links initially
    const desktopLinks = screen.getAllByRole("link", { name: /recursos/i });
    expect(desktopLinks).toHaveLength(1);

    // Click to open
    fireEvent.click(menuButton);

    // Button label and state should change
    expect(menuButton).toHaveAttribute("aria-label", "Fechar menu");
    expect(menuButton).toHaveAttribute("aria-expanded", "true");

    // Now we should have 2 links (desktop + mobile)
    const allLinks = screen.getAllByRole("link", { name: /recursos/i });
    expect(allLinks).toHaveLength(2);
  });
});
