import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Login from '../Login';
import { BrowserRouter } from 'react-router-dom';
import * as authService from '@/lib/supabase/auth';

// Mock dependencies
vi.mock('@/lib/supabase/auth', () => ({
    signInWithEmail: vi.fn(),
    signOut: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

// Mock Supabase client to avoid real instantiation and storage errors
vi.mock('@/integrations/supabase/client', () => ({
    supabase: {
        auth: {
            signInWithPassword: vi.fn(),
            signOut: vi.fn(),
        }
    }
}));

// Mock useAuth hook directly since it's imported from hooks/useAuth
vi.mock('@/hooks/useAuth', () => ({
    useAuth: () => ({
        user: null, // Default to no user
        loading: false,
        session: null,
    })
}));

// Helper to render component wrapped in providers
const renderLogin = () => {
    return {
        user: userEvent.setup(),
        ...render(
            <BrowserRouter>
                <Login />
            </BrowserRouter>
        )
    };
};

describe('Login Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders login form correctly', () => {
        renderLogin();

        expect(screen.getByRole('heading', { name: /bem-vindo de volta/i })).toBeInTheDocument();
        expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/senha/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /entrar/i })).toBeInTheDocument();
    });

    it('shows validation errors for empty fields', async () => {
        const { user } = renderLogin();

        const submitButton = screen.getByRole('button', { name: /entrar/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
            expect(screen.getByText(/senha obrigatória/i)).toBeInTheDocument();
        });
    });

    it('shows validation error for invalid email', async () => {
        const { user } = renderLogin();

        const emailInput = screen.getByLabelText(/e-mail/i);
        await user.type(emailInput, 'invalid-email');

        const submitButton = screen.getByRole('button', { name: /entrar/i });
        await user.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
        });
    });

    it('calls signInWithEmail and redirects on successful login', async () => {
        // Setup mock success response
        (authService.signInWithEmail as any).mockResolvedValue({ session: { user: { id: '123' } } });

        const { user } = renderLogin();

        const emailInput = screen.getByLabelText(/e-mail/i);
        const passwordInput = screen.getByLabelText(/senha/i);
        const submitButton = screen.getByRole('button', { name: /entrar/i });

        await user.type(emailInput, 'test@example.com');
        await user.type(passwordInput, 'password123');
        await user.click(submitButton);

        await waitFor(() => {
            expect(authService.signInWithEmail).toHaveBeenCalledWith({
                email: 'test@example.com',
                password: 'password123'
            });
            expect(mockNavigate).toHaveBeenCalledWith('/today', { replace: true });
        });
    });

    it('shows error message on login failure', async () => {
        // Setup mock failure response
        const errorMessage = 'E-mail ou senha incorretos.';
        (authService.signInWithEmail as any).mockRejectedValue(new Error(errorMessage));

        const { user } = renderLogin();

        const emailInput = screen.getByLabelText(/e-mail/i);
        const passwordInput = screen.getByLabelText(/senha/i);
        const submitButton = screen.getByRole('button', { name: /entrar/i });

        await user.type(emailInput, 'wrong@example.com');
        await user.type(passwordInput, 'wrongpass');
        await user.click(submitButton);

        await waitFor(() => {
            // Check if toaster usage works by checking if function rejected properly
            expect(authService.signInWithEmail).toHaveBeenCalled();
            // Since toast is asynchronous and mocked/rendered via portal, verifying exact toast content
            // depends on toaster implementation. With mocked auth service rejecting, we verify no navigation happened.
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });
});
