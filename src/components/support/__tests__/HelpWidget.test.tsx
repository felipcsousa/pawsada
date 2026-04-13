import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpWidget } from '@/components/support/HelpWidget';
import { useOnboardingExperience } from '@/contexts/OnboardingExperienceContext';
import { useOnboardingStatus } from '@/hooks/useOnboardingStatus';
import { useAuth } from '@/hooks/useAuth';
import Analytics from '@/lib/analytics';

// Mocks
jest.mock('@/contexts/OnboardingExperienceContext', () => ({
  useOnboardingExperience: jest.fn(),
}));

jest.mock('@/hooks/useOnboardingStatus', () => ({
  useOnboardingStatus: jest.fn(),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/lib/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
  },
}));

jest.mock('@/lib/appDomain', () => ({
  getSafeRedirectPath: jest.fn((path) => path),
}));

describe('HelpWidget', () => {
  const mockOpenOnboardingModal = jest.fn();
  const mockTrack = Analytics.track as jest.MockedFunction<typeof Analytics.track>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset localStorage
    localStorage.clear();
    localStorage.removeItem('pawsada_proactive_first-visit_shown');
    
    // Default mocks
    (useOnboardingExperience as jest.Mock).mockReturnValue({
      openOnboardingModal: mockOpenOnboardingModal,
    });
    
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      requiresOnboarding: false,
    });
    
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
    });
  });

  it('renders help button', () => {
    render(<HelpWidget />);
    expect(screen.getByLabelText('Ajuda')).toBeInTheDocument();
  });

  describe('Proactive Message - First Visit', () => {
    it('does NOT show "first-visit" message when onboarding is completed', async () => {
      // Setup: usuário já completou onboarding
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: false,
      });
      
      // Simula primeira visita
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      // Aguarda o delay de 5s + 2s = 7s
      await new Promise(resolve => setTimeout(resolve, 7500));
      
      // Não deve mostrar a mensagem
      expect(screen.queryByText(/Complete sua configuração inicial/)).not.toBeInTheDocument();
    });

    it('shows "first-visit" message when requiresOnboarding is true and first visit', async () => {
      // Setup: usuário precisa de onboarding
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      // Simula primeira visita
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      // Aguarda o delay
      await waitFor(() => {
        expect(screen.getByText(/Complete sua configuração inicial/)).toBeInTheDocument();
      }, { timeout: 8000 });
    });

    it('does NOT show "first-visit" message on second visit', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      // Simula segunda visita
      localStorage.setItem('pawsada_visits', '2');
      
      render(<HelpWidget />);
      
      await new Promise(resolve => setTimeout(resolve, 7500));
      
      expect(screen.queryByText(/Complete sua configuração inicial/)).not.toBeInTheDocument();
    });

    it('calls openOnboardingModal when clicking "first-visit" action', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await waitFor(() => {
        expect(screen.getByText(/Complete sua configuração inicial/)).toBeInTheDocument();
      }, { timeout: 8000 });
      
      const actionButton = screen.getByText(/Configurar agora/);
      await userEvent.click(actionButton);
      
      expect(mockOpenOnboardingModal).toHaveBeenCalled();
    });

    it('tracks analytics when showing proactive message', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await waitFor(() => {
        expect(mockTrack).toHaveBeenCalledWith('help_proactive_shown', {
          message_id: 'first-visit',
          message_type: 'openOnboarding',
        });
      }, { timeout: 8000 });
    });

    it('tracks analytics when clicking proactive message', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await waitFor(() => {
        expect(screen.getByText(/Configurar agora/)).toBeInTheDocument();
      }, { timeout: 8000 });
      
      const actionButton = screen.getByText(/Configurar agora/);
      await userEvent.click(actionButton);
      
      expect(mockTrack).toHaveBeenCalledWith('help_proactive_clicked', {
        message_id: 'first-visit',
        action: 'openOnboarding',
        href: '#onboarding',
      });
    });
  });

  describe('Fallback behavior', () => {
    it('opens support tab when onboarding modal fails to open', async () => {
      mockOpenOnboardingModal.mockImplementation(() => {
        throw new Error('Modal error');
      });
      
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await waitFor(() => {
        expect(screen.getByText(/Configurar agora/)).toBeInTheDocument();
      }, { timeout: 8000 });
      
      const actionButton = screen.getByText(/Configurar agora/);
      await userEvent.click(actionButton);
      
      // Deve mostrar erro e fallback para suporte
      await waitFor(() => {
        expect(mockTrack).toHaveBeenCalledWith('help_proactive_error', expect.any(Object));
      });
    });
  });

  describe('Help Widget Analytics', () => {
    it('tracks when help widget is opened', async () => {
      render(<HelpWidget />);
      
      const helpButton = screen.getByLabelText('Ajuda');
      await userEvent.click(helpButton);
      
      expect(mockTrack).toHaveBeenCalledWith('help_widget_opened', {
        source: 'fab_button',
      });
    });

    it('tracks when tabs are selected', async () => {
      render(<HelpWidget />);
      
      // Abre o widget
      await userEvent.click(screen.getByLabelText('Ajuda'));
      
      // Clica em FAQ
      await userEvent.click(screen.getByText('Perguntas frequentes'));
      
      expect(mockTrack).toHaveBeenCalledWith('help_tab_selected', { tab: 'faq' });
    });

    it('tracks when FAQ is opened', async () => {
      render(<HelpWidget />);
      
      // Abre o widget
      await userEvent.click(screen.getByLabelText('Ajuda'));
      
      // Vai para FAQ
      await userEvent.click(screen.getByText('Perguntas frequentes'));
      
      // Clica em uma pergunta
      await userEvent.click(screen.getByText('Como cadastrar um novo pet?'));
      
      expect(mockTrack).toHaveBeenCalledWith('help_faq_opened', {
        faq_id: '1',
        faq_question: 'Como cadastrar um novo pet?',
      });
    });
  });
});