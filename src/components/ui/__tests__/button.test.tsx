import { render, screen } from "@testing-library/react";
import { Button } from "../button";

// Mock lucide-react to avoid issues with icon rendering in tests
jest.mock("lucide-react", () => ({
  Loader2: jest.fn(() => <svg data-testid="loader-icon" />),
}));

describe("Button", () => {
  it("renders correctly", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole("button", { name: "Click me" })).toBeInTheDocument();
  });

  it("disables the button when disabled prop is true", () => {
    render(<Button disabled>Click me</Button>);
    expect(screen.getByRole("button", { name: "Click me" })).toBeDisabled();
  });

  it("shows loading state correctly", () => {
    render(<Button isLoading>Click me</Button>);
    const button = screen.getByRole("button"); // The name might be affected by the icon, let's just get by role
    expect(button).toBeDisabled();
    expect(screen.getByTestId("loader-icon")).toBeInTheDocument();
  });

  it("does not show loader when not loading", () => {
    render(<Button>Click me</Button>);
    expect(screen.queryByTestId("loader-icon")).not.toBeInTheDocument();
  });

  it("combines disabled and isLoading", () => {
    render(<Button disabled isLoading>Click me</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
    expect(screen.getByTestId("loader-icon")).toBeInTheDocument();
  });

  it("does not render loader when asChild is true", () => {
    // When asChild is true, we don't render the loader automatically
    render(
      <Button asChild isLoading>
        <a href="#">Link</a>
      </Button>
    );
    expect(screen.queryByTestId("loader-icon")).not.toBeInTheDocument();
  });
});
