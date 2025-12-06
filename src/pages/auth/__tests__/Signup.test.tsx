import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Signup from '../Signup';
import { BrowserRouter } from 'react-router-dom';
import * as authService from '@/lib/supabase/auth';

// Mock dependencies
vi.mock('@/lib/supabase/auth', () => ({
    signUpWithEmail: vi.fn(),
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
            signUp: vi.fn(),
            signOut: vi.fn(),
        }
    }
}));

// Mock useAuth hook directly
vi.mock('@/hooks/useAuth', () => ({
    useAuth: () => ({
        user: null,
        loading: false,
        session: null
    })
}));

// Mock PasswordStrength component as it might be complex
vi.mock('@/components/ui/password-strength', () => ({
    PasswordStrength: () => <div data-testid="password-strength">Strength Meter</div>
}));

const renderSignup = () => {
    render(
        <BrowserRouter>
            <Signup />
        </BrowserRouter>
    );
};

describe('Signup Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders signup form correctly', () => {
        renderSignup();

        expect(screen.getByRole('heading', { name: /criar conta grátis/i })).toBeInTheDocument();
        expect(screen.getByLabelText(/nome completo/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/^senha$/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/confirmar senha/i)).toBeInTheDocument();
        expect(screen.getByRole('checkbox')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /criar conta grátis/i })).toBeInTheDocument();
    });

    it('shows validation errors for empty fields', async () => {
        renderSignup();

        const submitButton = screen.getByRole('button', { name: /criar conta grátis/i });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText(/nome deve ter ao menos 3 caracteres/i)).toBeInTheDocument();
            expect(screen.getByText(/e-mail inválido/i)).toBeInTheDocument();
            expect(screen.getByText(/senha deve ter no mínimo 8 caracteres/i)).toBeInTheDocument();
            expect(screen.getByText(/você precisa aceitar os termos/i)).toBeInTheDocument();
        });
    });

    it('validates password mismatch', async () => {
        renderSignup();

        fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'password123' } });
        fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: 'password456' } });

        fireEvent.click(screen.getByRole('button', { name: /criar conta grátis/i }));

        await waitFor(() => {
            expect(screen.getByText(/as senhas não coincidem/i)).toBeInTheDocument();
        });
    });

    it('calls signUpWithEmail and redirects on successful signup (no email confirm needed)', async () => {
        // Setup mock success response (session exists immediately)
        (authService.signUpWithEmail as any).mockResolvedValue({
            session: { user: { id: '123' } },
            user: { id: '123', email_confirmed_at: new Date().toISOString() }
        });

        renderSignup();

        fireEvent.change(screen.getByLabelText(/nome completo/i), { target: { value: 'John Doe' } });
        fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: 'john@example.com' } });
        fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'password123' } });
        fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: 'password123' } });

        // Check terms
        const termsCheckbox = screen.getByRole('checkbox');
        fireEvent.click(termsCheckbox);

        const submitButton = screen.getByRole('button', { name: /criar conta grátis/i });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(authService.signUpWithEmail).toHaveBeenCalledWith({
                name: 'John Doe',
                email: 'john@example.com',
                password: 'password123'
            });
            expect(mockNavigate).toHaveBeenCalledWith('/onboarding');
        });
    });

    it('redirects to login if email confirmation is required', async () => {
        // Setup mock success response (no session, meaning email confirm needed)
        (authService.signUpWithEmail as any).mockResolvedValue({
            session: null,
            user: { id: '123', email_confirmed_at: null }
        });

        renderSignup();

        fireEvent.change(screen.getByLabelText(/nome completo/i), { target: { value: 'Jane Doe' } });
        fireEvent.change(screen.getByLabelText(/e-mail/i), { target: { value: 'jane@example.com' } });
        fireEvent.change(screen.getByLabelText(/^senha$/i), { target: { value: 'password123' } });
        fireEvent.change(screen.getByLabelText(/confirmar senha/i), { target: { value: 'password123' } });

        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: /criar conta grátis/i }));

        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/auth/login');
        });
    });
});
