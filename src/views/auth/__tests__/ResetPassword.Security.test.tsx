import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ResetPassword from "../ResetPassword";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";

jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: {} } }),
      onAuthStateChange: jest.fn().mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } }),
    }
  }
}));

const mockUseRouter = useRouter as jest.Mock;
const mockUseAuth = useAuth as jest.Mock;

describe("ResetPassword Security Limits", () => {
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
    render(<ResetPassword />);

    // Wait for session check to complete so the form is rendered
    await waitFor(() => {
      expect(screen.queryByText(/Acessando link de recuperação/i)).not.toBeInTheDocument();
    });

    // The button should be disabled initially but we can type into inputs
    const passwordInput = await screen.findByLabelText(/^Nova senha$/i);
    const confirmPasswordInput = await screen.findByLabelText(/Confirmar nova senha/i);

    const longPassword = "A1a".repeat(25); // 75 characters

    // Fast typing bypassing slow DOM userEvent typing
    fireEvent.change(passwordInput, { target: { value: longPassword } });
    fireEvent.change(confirmPasswordInput, { target: { value: longPassword } });

    // Assuming we have to blur or submit to see the error message
    fireEvent.blur(confirmPasswordInput);

    const submitButton = screen.getByRole("button", { name: /Salvar nova senha/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getAllByText(/Senha muito longa/i).length).toBeGreaterThan(0);
    });
  });
});
