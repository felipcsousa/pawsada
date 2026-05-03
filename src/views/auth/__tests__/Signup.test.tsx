import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import * as authService from "@/domains/platform/auth";

const signUpWithEmailMock = jest.fn();
const useAuthMock = jest.fn(() => ({
  user: null,
  loading: false,
  session: null,
}));

jest.mock("next/navigation", () => {
  const actual = jest.requireActual("next/navigation");
  return {
    __esModule: true,
    ...actual,
    useSearchParams: jest.fn(() => new URLSearchParams("")),
  };
});

jest.mock("@/hooks/useAuth", () => ({
  __esModule: true,
  useAuth: useAuthMock,
}));

jest.mock("@/domains/platform/auth", () => ({
  __esModule: true,
  signUpWithEmail: signUpWithEmailMock,
  signOut: jest.fn(),
}));

jest.mock("@/components/ui/password-strength", () => ({
  __esModule: true,
  PasswordStrength: () => <div data-testid="password-strength">Strength Meter</div>,
}));

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  prefetch: jest.fn(),
  refresh: jest.fn(),
  back: jest.fn(),
  forward: jest.fn(),
} as const;

process.env.NEXT_PUBLIC_APP_ORIGIN = "";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { default: Signup } = require("../Signup");

const renderSignup = () => {
  render(
    <AppRouterContext.Provider value={mockRouter as AppRouterInstance}>
      <Signup />
    </AppRouterContext.Provider>
  );
};

describe("Signup Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    signUpWithEmailMock.mockReset();
    useAuthMock.mockReturnValue({
      user: null,
      loading: false,
      session: null,
    });
    mockRouter.push.mockReset();
    mockRouter.replace.mockReset();
    mockRouter.prefetch.mockReset();
    mockRouter.refresh.mockReset();
    mockRouter.back.mockReset();
    mockRouter.forward.mockReset();
  });

  it("renders signup form correctly", () => {
    renderSignup();

    expect(screen.getByRole("heading", { name: /criar conta grátis/i })).toBeInTheDocument();
    expect(screen.getByText(/benefícios de lançamento incluídos/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nome completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^senha$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirmar senha/i)).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /criar conta grátis/i })).toBeInTheDocument();
  });

  it("renders inputs with correct autocomplete attributes", () => {
    renderSignup();

    expect(screen.getByLabelText(/nome completo/i)).toHaveAttribute("autocomplete", "name");
    expect(screen.getByLabelText(/e-mail/i)).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText(/^senha$/i)).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByLabelText(/confirmar senha/i)).toHaveAttribute("autocomplete", "new-password");
  });

  it("shows validation errors for empty fields", async () => {
    renderSignup();

    const submitButton = screen.getByRole("button", { name: /criar conta grátis/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/nome deve ter ao menos 3 caracteres/i)).toBeInTheDocument();
      expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
      expect(screen.getByText(/senha deve ter no mínimo 8 caracteres/i)).toBeInTheDocument();
      expect(screen.getByText(/você precisa aceitar os termos/i)).toBeInTheDocument();

      const checkbox = screen.getByRole("checkbox");
      expect(checkbox).toHaveAttribute("aria-invalid", "true");
      expect(checkbox).toHaveAttribute("aria-describedby", "acceptTerms-error");
    });
  });

  it("shows validation errors for weak password", async () => {
    renderSignup();

    fireEvent.change(screen.getByLabelText(/nome completo/i), { target: { value: "John Doe" } });
    fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: "john@example.com" } });

    // Weak password: only lowercase, no uppercase, no numbers (but length > 8)
    fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: "passwordonly" } });
    fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: "passwordonly" } });
    fireEvent.click(screen.getByRole("checkbox"));

    const submitButton = screen.getByRole("button", { name: /criar conta grátis/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/deve conter ao menos uma letra maiúscula/i)).toBeInTheDocument();
    });

    // Try another weak password: Uppercase but no number
    fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: "PasswordOnly" } });
    fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: "PasswordOnly" } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/deve conter ao menos um número/i)).toBeInTheDocument();
    });
  });

  it("redirects to onboarding on successful signup with session", async () => {
    signUpWithEmailMock.mockResolvedValue({
      session: { user: { id: "123" } },
      user: { email_confirmed_at: "now" },
    });

    renderSignup();

    fireEvent.change(screen.getByLabelText(/nome completo/i), { target: { value: "John Doe" } });
    fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: "Password123" } });
    fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: "Password123" } });

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /criar conta grátis/i }));

    await waitFor(() => {
      expect(signUpWithEmailMock).toHaveBeenCalledWith({
        name: "John Doe",
        email: "john@example.com",
        password: "Password123",
      });
      expect(mockRouter.push).toHaveBeenCalledWith("/onboarding", { replace: true });
    });
  });

  it("redirects to login if email confirmation is required", async () => {
    signUpWithEmailMock.mockResolvedValue({
      session: null,
      user: { id: "123", email_confirmed_at: null },
    });

    renderSignup();

    fireEvent.change(screen.getByLabelText(/nome completo/i), { target: { value: "Jane Doe" } });
    fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: "jane@example.com" } });
    fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: "Password123" } });
    fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: "Password123" } });

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /criar conta grátis/i }));

    await waitFor(() => {
      expect(mockRouter.push).toHaveBeenCalledWith("/auth/login", { replace: true });
    });
  });
});
