import { render, screen, waitFor } from "@testing-library/react";
import Index from "../marketing/LandingPage";

// Mock next/image
jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: (props: any) => <img {...props} />,
}));

// Mock Navbar since it might use browser APIs
jest.mock("@/components/Navbar", () => () => <div data-testid="navbar">Navbar</div>);

// Mock IndexFaq to avoid testing it here, but we want to test the dynamic loading if possible.
// However, since we are changing it to dynamic, we might want to see if it renders.
// For now, let's just ensure the page renders.

describe("Index Page", () => {
  it("renders without crashing", () => {
    render(<Index />);
    expect(screen.getByText(/A nova recepção do seu/i)).toBeInTheDocument();

    // Check for main landmark
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveAttribute("id", "main-content");
  });
});
