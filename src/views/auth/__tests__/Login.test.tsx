import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, jest, afterAll } from "@jest/globals";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import * as authService from "@/domains/platform/auth";

const signInWithEmailMock = jest.fn();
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
  signInWithEmail: signInWithEmailMock,
  signOut: jest.fn(),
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
const { default: Login } = require("../Login");

const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => { });

const renderLogin = () => {
  return {
    user: userEvent.setup(),
    ...render(
      <AppRouterContext.Provider value={mockRouter as AppRouterInstance}>
        <Login />
      </AppRouterContext.Provider>
    ),
  };
};

describe("Login Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    signInWithEmailMock.mockReset();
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

  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  it("renders login form correctly", () => {
    renderLogin();

    expect(screen.getByRole("heading", { name: /bem-vindo de volta/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Senha")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /entrar/i })).toBeInTheDocument();
  });

  it("renders inputs with correct autocomplete attributes", () => {
    renderLogin();

    const emailInput = screen.getByLabelText(/e-mail/i);
    const passwordInput = screen.getByLabelText("Senha");

    expect(emailInput).toHaveAttribute("autocomplete", "email");
    expect(passwordInput).toHaveAttribute("autocomplete", "current-password");
  });

  it("shows validation errors for empty fields", async () => {
    const { user } = renderLogin();

    const submitButton = screen.getByRole("button", { name: /entrar/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
      expect(screen.getByText(/senha obrigatória/i)).toBeInTheDocument();
    });
  });

  it("shows validation error for invalid email", async () => {
    const { user } = renderLogin();

    const emailInput = screen.getByLabelText(/e-mail/i);
    await user.type(emailInput, "invalid-email");

    const submitButton = screen.getByRole("button", { name: /entrar/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
    });
  });

  it("calls signInWithEmail and redirects on successful login", async () => {
    signInWithEmailMock.mockResolvedValue({ session: { user: { id: "123" } } });

    const { user } = renderLogin();

    await user.type(screen.getByLabelText(/e-mail/i), "test@example.com");
    await user.type(screen.getByLabelText("Senha"), "password123");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => {
      expect(signInWithEmailMock).toHaveBeenCalledWith({
        email: "test@example.com",
        password: "password123",
      });
      expect(mockRouter.push).toHaveBeenCalledWith("/today", { replace: true });
    });
  });

  it("shows error message on login failure", async () => {
    const errorMessage = "E-mail ou senha incorretos.";
    signInWithEmailMock.mockRejectedValue(new Error(errorMessage));

    const { user } = renderLogin();

    await user.type(screen.getByLabelText(/e-mail/i), "wrong@example.com");
    await user.type(screen.getByLabelText("Senha"), "wrongpass");
    await user.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => {
      expect(signInWithEmailMock).toHaveBeenCalled();
      expect(mockRouter.push).not.toHaveBeenCalled();
    });
  });
});
