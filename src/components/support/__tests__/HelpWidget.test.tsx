import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpWidget } from '@/components/support/HelpWidget';
import { useOnboardingExperience } from '@/contexts/OnboardingExperienceContext';
import { useOnboardingStatus } from '@/hooks/useOnboardingStatus';
import { Analytics } from '@/domains/platform/analytics';

// Mocks
jest.mock('@/contexts/OnboardingExperienceContext', () => ({
  useOnboardingExperience: jest.fn(),
}));

jest.mock('@/hooks/useOnboardingStatus', () => ({
  useOnboardingStatus: jest.fn(),
}));

jest.mock('@/domains/platform/analytics', () => ({
  Analytics: {
    track: jest.fn(),
  },
}));

jest.mock('@/lib/appDomain', () => ({
  getSafeRedirectPath: jest.fn((path) => path),
}));

const mockWindowOpen = jest.fn();
Object.defineProperty(window, 'open', {
  writable: true,
  value: mockWindowOpen,
});

describe('HelpWidget', () => {
  const mockOpenOnboardingModal = jest.fn();
  const mockTrack = Analytics.track as jest.MockedFunction<typeof Analytics.track>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    localStorage.clear();
    localStorage.removeItem('pawsada_proactive_first-visit_shown');
    
    (useOnboardingExperience as jest.Mock).mockReturnValue({
      openOnboardingModal: mockOpenOnboardingModal,
    });
    
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      requiresOnboarding: false,
    });
    
  });

  it('renders help button', () => {
    render(<HelpWidget />);
    expect(screen.getByLabelText('Ajuda')).toBeInTheDocument();
  });

  describe('Proactive Message - First Visit', () => {
    it('does NOT show "first-visit" message when onboarding is completed', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: false,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await new Promise(resolve => setTimeout(resolve, 7500));
      
      expect(screen.queryByText(/Complete sua configuração inicial/)).not.toBeInTheDocument();
    });

    it('shows "first-visit" message when requiresOnboarding is true and first visit', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
      localStorage.setItem('pawsada_visits', '0');
      
      render(<HelpWidget />);
      
      await waitFor(() => {
        expect(screen.getByText(/Complete sua configuração inicial/)).toBeInTheDocument();
      }, { timeout: 8000 });
    });

    it('does NOT show "first-visit" message on second visit', async () => {
      (useOnboardingStatus as jest.Mock).mockReturnValue({
        requiresOnboarding: true,
      });
      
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
        expect(screen.getByText(/Configurar agora/)).toBeInTheDocument();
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
    it('handles error when onboarding modal fails to open', async () => {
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
      
      await userEvent.click(screen.getByLabelText('Ajuda'));
      
      await userEvent.click(screen.getByText('Perguntas frequentes'));
      
      expect(mockTrack).toHaveBeenCalledWith('help_tab_selected', { tab: 'faq' });
    });

    it('tracks when FAQ is opened', async () => {
      render(<HelpWidget />);
      
      await userEvent.click(screen.getByLabelText('Ajuda'));
      
      await userEvent.click(screen.getByText('Perguntas frequentes'));
      
      await userEvent.click(screen.getByText('Como cadastrar um novo pet?'));
      
      expect(mockTrack).toHaveBeenCalledWith('help_faq_opened', {
        faq_id: '1',
        faq_question: 'Como cadastrar um novo pet?',
      });
    });
  });

  describe('Support external link', () => {
    it('opens support URL when clicking "Falar com suporte"', async () => {
      render(<HelpWidget />);
      
      await userEvent.click(screen.getByLabelText('Ajuda'));
      
      const supportButton = screen.getByText('Falar com suporte');
      await userEvent.click(supportButton);
      
      expect(mockWindowOpen).toHaveBeenCalledWith(
        expect.stringContaining('mailto:suporte@pawsada.com.br'),
        '_blank',
        'noopener'
      );
      expect(mockTrack).toHaveBeenCalledWith('support_external_opened', {
        source: 'help_widget',
      });
    });

    it('opens support URL from search empty results', async () => {
      render(<HelpWidget />);
      
      await userEvent.click(screen.getByLabelText('Ajuda'));
      await userEvent.click(screen.getByText('Buscar ajuda'));
      
      // Type a query that won't match any FAQ
      const searchInput = screen.getByPlaceholderText('Digite sua dúvida...');
      await userEvent.type(searchInput, 'xyznonexistent');
      
      expect(screen.getByText('Falar com suporte')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Falar com suporte/i }));
      
      expect(mockWindowOpen).toHaveBeenCalled();
    });

    it('opens support URL from proactive billing help action', async () => {
      localStorage.setItem('pawsada_signup_date', (Date.now() - (8 * 24 * 60 * 60 * 1000)).toString());
      localStorage.setItem('pawsada_visits', '2');

      render(<HelpWidget />);

      await waitFor(() => {
        expect(screen.getByText(/Precisa de ajuda com faturamento ou upgrade/i)).toBeInTheDocument();
      }, { timeout: 8000 });

      await userEvent.click(screen.getByRole('button', { name: /Falar com suporte/i }));

      expect(mockWindowOpen).toHaveBeenCalledWith(
        expect.stringContaining('mailto:suporte@pawsada.com.br'),
        '_blank',
        'noopener'
      );
      expect(mockTrack).toHaveBeenCalledWith('support_external_opened', {
        source: 'proactive_message',
      });
    });
  });
});
