import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Signup from "../Signup";
import { useAuth } from "@/hooks/useAuth";
import { signUpWithEmail } from "@/domains/platform/auth";
import { useRouter } from "next/navigation";

// Mock dependencies
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/domains/platform/auth", () => ({
  signUpWithEmail: jest.fn(),
}));

const mockUseRouter = useRouter as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

describe("Signup Security Limits", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseRouter.mockReturnValue({
      push: jest.fn(),
    });
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
    });
  });

  it("should reject passwords longer than 72 characters", async () => {
    render(<Signup />);
    const user = userEvent.setup();

    const nameInput = screen.getByLabelText(/Nome completo/i);
    const emailInput = screen.getByLabelText(/E-mail/i);
    const passwordInput = screen.getByLabelText(/^Senha$/i);
    const confirmPasswordInput = screen.getByLabelText(/Confirmar senha/i);
    const acceptTermsCheckbox = screen.getByRole("checkbox", {
      name: /Li e aceito os/i,
    });

    await user.type(nameInput, "John Doe");
    await user.type(emailInput, "john@example.com");

    const longPassword = "A1a".repeat(25); // 75 characters

    // Type password directly to bypass slow typing
    fireEvent.change(passwordInput, { target: { value: longPassword } });
    fireEvent.change(confirmPasswordInput, { target: { value: longPassword } });

    await user.click(acceptTermsCheckbox);

    const submitButton = screen.getByRole("button", { name: /Criar conta/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getAllByText(/Senha muito longa/i).length).toBeGreaterThan(0);
    });
  });
});
