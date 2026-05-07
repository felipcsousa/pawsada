import { render, screen } from "@testing-library/react";
import Index from "../marketing/LandingPage";

// Mock next/image
jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: (props: any) => <img {...props} />,
}));

// Mock Navbar since it might use browser APIs
jest.mock("@/components/Navbar", () => () => <div data-testid="navbar">Navbar</div>);

describe("Index Page", () => {
  it("renders without crashing", () => {
    render(<Index />);
    expect(screen.getByText(/A nova recepção do seu/i)).toBeInTheDocument();

    // Check for main landmark
    const main = screen.getByRole("main");
    expect(main).toBeInTheDocument();
    expect(main).toHaveAttribute("id", "main-content");
  });

  it("shows product-proof features instead of fake metrics", () => {
    render(<Index />);

    // New product-proof section content should be present
    // Some feature names appear in multiple sections, so use getAllByText
    expect(screen.getAllByText("Check-in Digital").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Diário do Pet").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Agenda Visual").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Controle de Vacinas")).toBeInTheDocument();

    // Section heading should reflect product proof, not fake metrics
    expect(screen.getByText(/Tudo funciona/i)).toBeInTheDocument();
  });

  it("does not render removed fake metrics", () => {
    render(<Index />);

    expect(screen.queryByText("5k+")).not.toBeInTheDocument();
    expect(screen.queryByText("20k+")).not.toBeInTheDocument();
    expect(screen.queryByText("98%")).not.toBeInTheDocument();
  });

  it("does not render the unapproved testimonial", () => {
    render(<Index />);

    expect(screen.queryByText(/Amanda Lopes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hotel Patinhas Felizes/i)).not.toBeInTheDocument();
  });

  it("renders the three-step onboarding section", () => {
    render(<Index />);

    expect(screen.getByText("Cadastre seu hotel")).toBeInTheDocument();
    expect(screen.getByText("Registre os hóspedes")).toBeInTheDocument();
    expect(screen.getByText("Encante os tutores")).toBeInTheDocument();
    expect(screen.getByText(/Comece em três passos/i)).toBeInTheDocument();
  });
});
