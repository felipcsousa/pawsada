import { render, screen } from "@testing-library/react";
import { PasswordStrength } from "../password-strength";

describe("PasswordStrength", () => {
  it("renders nothing when password is empty", () => {
    const { container } = render(<PasswordStrength password="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders strength label when password is provided with sufficient score", () => {
    render(<PasswordStrength password="password123" />);
    // "password123": length 11 (>=8 -> +1), digits (+1) -> score 2 "Fraca"
    expect(screen.getByText(/Força da senha:/)).toBeInTheDocument();
  });

  it("updates strength label as password changes", () => {
    const { rerender } = render(<PasswordStrength password="weak1" />);
    // "weak1": length 5, digit (+1) -> score 1 "Muito fraca"
    expect(screen.getByText("Muito fraca")).toBeInTheDocument();

    rerender(<PasswordStrength password="StrongPassword123!" />);
    // length >12 (+2), mixed case (+1), digit (+1), special (+1) -> score 5 "Muito forte"
    expect(screen.getByText("Muito forte")).toBeInTheDocument();
  });

  it("has aria-live attribute for accessibility", () => {
    render(<PasswordStrength password="password123" />);
    // This is expected to fail before implementation
    const statusRegion = screen.getByText(/Força da senha:/).closest("p");
    expect(statusRegion).toHaveAttribute("aria-live", "polite");
    expect(statusRegion).toHaveAttribute("aria-atomic", "true");
  });

  it("hides visual bars from screen readers", () => {
    const { container } = render(<PasswordStrength password="password123" />);
    // The bars container is the first child of the outer div
    const barsContainer = container.firstChild?.firstChild;
    expect(barsContainer).toHaveAttribute("aria-hidden", "true");
  });
});
