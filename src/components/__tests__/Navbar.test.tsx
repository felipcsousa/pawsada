import { render, screen } from "@testing-library/react";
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
});
