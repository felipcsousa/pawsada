import { render, screen } from "@testing-library/react";
import { AuthField } from "../AuthField";
import { describe, it, expect, jest } from "@jest/globals";

describe("AuthField", () => {
  const mockRegister = {
    name: "test",
    onBlur: jest.fn(),
    onChange: jest.fn(),
    ref: jest.fn(),
  };

  it("renders with basic props", () => {
    render(
      <AuthField
        id="test-field"
        label="Test Field"
        register={mockRegister}
      />
    );
    expect(screen.getByLabelText("Test Field")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("applies aria-invalid when there is an error", () => {
    render(
      <AuthField
        id="test-field"
        label="Test Field"
        error="Something went wrong"
        register={mockRegister}
      />
    );

    const input = screen.getByLabelText("Test Field");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "test-field-error");
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("does not apply aria-invalid (or sets it to false) when there is no error", () => {
    render(
      <AuthField
        id="test-field"
        label="Test Field"
        register={mockRegister}
      />
    );

    const input = screen.getByLabelText("Test Field");
    // When passed as boolean false to aria-invalid, React usually renders aria-invalid="false"
    // However, if we don't pass it, it shouldn't be there.
    // Since we plan to pass `aria-invalid={!!error}`, if error is undefined, !!error is false.
    // React renders `aria-invalid="false"` for boolean false.
    // But let's check what it does currently (it should not have it at all).
    // And after change, it should probably be false.

    // For now, let's just check it doesn't have "true".
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });
});
