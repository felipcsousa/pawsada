'use client';

import { useState, useEffect, useRef } from 'react';
import { HelpCircle, X, Search, MessageSquare, FileText, ChevronRight, Send, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { useOnboardingExperience } from '@/contexts/OnboardingExperienceContext';
import { useOnboardingStatus } from '@/hooks/useOnboardingStatus';
import Analytics from '@/lib/analytics';
import { getSafeRedirectPath } from '@/lib/appDomain';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

interface ProactiveMessage {
  id: string;
  message: string;
  action?: {
    label: string;
    href: string;
    action?: 'openOnboarding' | 'openSupport';
  };
  condition: () => boolean;
}

const FAQS: FAQItem[] = [
  {
    id: '1',
    question: 'Como cadastrar um novo pet?',
    answer: 'Vá até a seção "Clientes", selecione um tutor e clique em "Adicionar Pet". Preencha as informações do pet e salve.'
  },
  {
    id: '2',
    question: 'Como criar uma reserva?',
    answer: 'Na página de reservas, clique em "Nova Reserva", selecione o tutor e o pet, escolha as datas e finalize.'
  },
  {
    id: '3',
    question: 'Como funciona o calendário de ocupação?',
    answer: 'O calendário mostra visualmente as vagas ocupadas e disponíveis. Cores indicam diferentes status das reservas.'
  },
  {
    id: '4',
    question: 'Posso editar uma reserva já confirmada?',
    answer: 'Sim! Acesse a reserva e clique em "Editar". Altere as datas ou informações necessárias.'
  },
  {
    id: '5',
    question: 'Como adicionar mais usuários ao meu hotel?',
    answer: 'Em Configurações > Equipe, você pode convidar novos usuários informando o email deles.'
  }
];

function useProactiveMessages() {
  const { requiresOnboarding } = useOnboardingStatus();
  
  const messages: ProactiveMessage[] = [
    {
      id: 'first-visit',
      message: '👋 Complete sua configuração inicial para começar a usar o Pawsada!',
      action: {
        label: 'Configurar agora',
        href: '#onboarding',
        action: 'openOnboarding'
      },
      condition: () => {
        const visits = parseInt(localStorage.getItem('pawsada_visits') || '0');
        const shown = localStorage.getItem('pawsada_proactive_first-visit_shown');
        // Só mostra se:
        // 1. É primeira visita (visits === 1)
        // 2. Requer onboarding
        // 3. Ainda não foi mostrada
        return visits === 1 && requiresOnboarding && !shown;
      }
    },
    {
      id: 'five-pets',
      message: '🎉 Cadastrou 5 pets! Seu hotel está crescendo!',
      condition: () => {
        const petsCount = parseInt(localStorage.getItem('pawsada_pets_count') || '0');
        const shown = localStorage.getItem('pawsada_proactive_five-pets_shown');
        return petsCount >= 5 && !shown;
      }
    },
    {
      id: 'billing-help',
      message: '💳 Precisa de ajuda com faturamento ou upgrade?',
      action: {
        label: 'Falar com suporte',
        href: '#support',
        action: 'openSupport'
      },
      condition: () => {
        const daysSinceSignup = Math.floor(
          (Date.now() - parseInt(localStorage.getItem('pawsada_signup_date') || Date.now().toString())) / (1000 * 60 * 60 * 24)
        );
        const shown = localStorage.getItem('pawsada_proactive_billing-help_shown');
        return daysSinceSignup >= 7 && !shown;
      }
    }
  ];

  return messages;
}

export function HelpWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'faq' | 'support' | 'search'>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFaq, setSelectedFaq] = useState<FAQItem | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [supportForm, setSupportForm] = useState({
    name: '',
    email: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [proactiveMessage, setProactiveMessage] = useState<ProactiveMessage | null>(null);
  const [showProactive, setShowProactive] = useState(false);
  const { user } = useAuth();
  const { openOnboardingModal } = useOnboardingExperience();
  const PROACTIVE_MESSAGES = useProactiveMessages();

  // Load user data into form
  useEffect(() => {
    if (user) {
      setSupportForm(prev => ({
        ...prev,
        email: user.email || ''
      }));
    }
  }, [user]);

  // Track visits
  useEffect(() => {
    const visits = parseInt(localStorage.getItem('pawsada_visits') || '0');
    localStorage.setItem('pawsada_visits', (visits + 1).toString());
    
    if (!localStorage.getItem('pawsada_signup_date')) {
      localStorage.setItem('pawsada_signup_date', Date.now().toString());
    }
  }, []);

  // Check for proactive messages
  useEffect(() => {
    const checkProactiveMessages = () => {
      for (const message of PROACTIVE_MESSAGES) {
        if (message.condition()) {
          setProactiveMessage(message);
          setTimeout(() => {
            setShowProactive(true);
            // Track: mensagem proativa exibida
            Analytics.track('help_proactive_shown', { 
              message_id: message.id,
              message_type: message.action?.action || 'info'
            });
          }, 2000);
          
          // Mark as shown
          localStorage.setItem(`pawsada_proactive_${message.id}_shown`, 'true');
          break;
        }
      }
    };

    // Delay to not be intrusive immediately
    const timer = setTimeout(checkProactiveMessages, 5000);
    return () => clearTimeout(timer);
  }, [PROACTIVE_MESSAGES]);

  const handleProactiveAction = () => {
    if (!proactiveMessage?.action) return;

    const action = proactiveMessage.action.action;
    
    // Track: clique na mensagem proativa
    Analytics.track('help_proactive_clicked', { 
      message_id: proactiveMessage.id,
      action: action || 'navigate',
      href: proactiveMessage.action.href
    });

    try {
      if (action === 'openOnboarding') {
        // Abre modal de onboarding
        openOnboardingModal();
      } else if (action === 'openSupport') {
        // Abre aba de suporte no help widget
        setIsOpen(true);
        setActiveTab('support');
      } else if (proactiveMessage.action.href.startsWith('http')) {
        // Navegação externa
        window.open(proactiveMessage.action.href, '_blank');
      } else if (proactiveMessage.action.href.startsWith('#')) {
        // Anchor link - não faz nada por enquanto
        console.warn('Anchor links not supported in proactive messages');
      } else {
        // Navegação interna via router
        window.location.href = getSafeRedirectPath(proactiveMessage.action.href, '/today');
      }
    } catch (error) {
      // Track: erro ao abrir ação
      Analytics.track('help_proactive_error', { 
        message_id: proactiveMessage.id,
        action: action || 'navigate',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      // Fallback: abre suporte
      toast.error('Não foi possível abrir. Redirecionando para suporte...');
      setIsOpen(true);
      setActiveTab('support');
    }
    
    dismissProactive();
  };

  const filteredFaqs = FAQS.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...supportForm,
          userId: user?.id,
          url: window.location.href,
          userAgent: navigator.userAgent
        })
      });

      if (response.ok) {
        setShowSuccess(true);
        setSupportForm({ name: '', email: '', description: '' });
        
        // Track: ticket enviado com sucesso
        Analytics.track('support_ticket_submitted', {
          source: 'help_widget'
        });
        
        setTimeout(() => {
          setShowSuccess(false);
          setActiveTab('home');
        }, 3000);
      } else {
        throw new Error('Failed to submit ticket');
      }
    } catch (error) {
      // Track: erro ao enviar ticket
      Analytics.track('support_ticket_error', {
        source: 'help_widget',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      toast.error('Erro ao enviar ticket. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const dismissProactive = () => {
    setShowProactive(false);
    setTimeout(() => setProactiveMessage(null), 300);
  };

  return (
    <>
      {/* Proactive Message Toast */}
      {showProactive && proactiveMessage && (
        <div 
          className={cn(
            "fixed bottom-24 right-6 z-50 max-w-sm transition-all duration-300",
            showProactive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          )}
        >
          <div className="bg-white rounded-2xl shadow-lg border border-ink-200 p-4 animate-in slide-in-from-bottom-2">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm text-ink-800">{proactiveMessage.message}</p>
                {proactiveMessage.action && (
                  <button
                    type="button"
                    onClick={handleProactiveAction}
                    className="mt-2 text-sm font-medium text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm"
                  >
                    {proactiveMessage.action.label} →
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={dismissProactive}
                className="text-ink-400 hover:text-ink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm"
                aria-label="Fechar mensagem"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          // Track: help widget aberto
          Analytics.track('help_widget_opened', {
            source: 'fab_button'
          });
        }}
        className={cn(
          "fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-300",
          "bg-brand-600 text-white hover:bg-brand-700 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
          isOpen && "scale-0 opacity-0"
        )}
        aria-label="Ajuda"
      >
        <HelpCircle className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Help Dialog */}
      <Dialog open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) {
          // Track: help widget fechado
          Analytics.track('help_widget_closed', {
            last_tab: activeTab
          });
        }
      }}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-hidden p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-ink-200">
            <DialogTitle className="flex items-center gap-2">
              {activeTab === 'home' && 'Centro de Ajuda'}
              {activeTab === 'faq' && 'Perguntas Frequentes'}
              {activeTab === 'search' && 'Buscar'}
              {activeTab === 'support' && 'Falar com Suporte'}
            </DialogTitle>
          </DialogHeader>

          <div className="px-6 py-4 overflow-y-auto max-h-[60vh]">
            {showSuccess ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-ink-900 mb-2">
                  Ticket enviado!
                </h3>
                <p className="text-sm text-ink-600">
                  Responderemos em até 24 horas úteis.
                </p>
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('search');
                        Analytics.track('help_tab_selected', { tab: 'search' });
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-xl border border-ink-200 hover:border-brand-300 hover:bg-brand-50 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                    >
                      <div className="h-10 w-10 rounded-lg bg-brand-100 flex items-center justify-center">
                        <Search className="h-5 w-5 text-brand-600" aria-hidden="true" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-ink-900">Buscar ajuda</p>
                        <p className="text-sm text-ink-500">Encontre respostas rápidas</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('faq');
                        Analytics.track('help_tab_selected', { tab: 'faq' });
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-xl border border-ink-200 hover:border-brand-300 hover:bg-brand-50 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                    >
                      <div className="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center">
                        <FileText className="h-5 w-5 text-purple-600" aria-hidden="true" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-ink-900">Perguntas frequentes</p>
                        <p className="text-sm text-ink-500">5 principais dúvidas</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('support');
                        Analytics.track('help_tab_selected', { tab: 'support' });
                      }}
                      className="w-full flex items-center gap-3 p-4 rounded-xl border border-ink-200 hover:border-brand-300 hover:bg-brand-50 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                    >
                      <div className="h-10 w-10 rounded-lg bg-orange-100 flex items-center justify-center">
                        <MessageSquare className="h-5 w-5 text-orange-600" aria-hidden="true" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-ink-900">Falar com suporte</p>
                        <p className="text-sm text-ink-500">Resposta em até 24h</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    </button>

                    <div className="mt-6 p-4 bg-ink-50 rounded-xl">
                      <p className="text-xs text-ink-500 text-center">
                        SLA: Resposta em até 24 horas úteis
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'search' && (
                  <div className="space-y-4">
                    <label htmlFor="help-search" className="sr-only">Buscar na ajuda</label>
                    <div className="relative">
                      <Input
                        id="help-search"
                        ref={searchInputRef}
                        placeholder="Digite sua dúvida..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Buscar na central de ajuda"
                        className={searchQuery ? "pr-10" : ""}
                        autoFocus
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            searchInputRef.current?.focus();
                          }}
                          aria-label="Limpar busca"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {searchQuery && filteredFaqs.length === 0 && (
                        <p className="text-sm text-ink-500 text-center py-4">
                          Nenhum resultado encontrado.
                          <button
                            type="button"
                            onClick={() => setActiveTab('support')}
                            className="block mt-2 text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm"
                          >
                            Abrir ticket com suporte →
                          </button>
                        </p>
                      )}
                      {filteredFaqs.map(faq => (
                        <button
                          type="button"
                          key={faq.id}
                          onClick={() => {
                            setSelectedFaq(faq);
                            Analytics.track('help_faq_opened', { 
                              faq_id: faq.id,
                              faq_question: faq.question 
                            });
                          }}
                          className="w-full text-left p-3 rounded-lg hover:bg-ink-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                        >
                          <p className="font-medium text-ink-900">{faq.question}</p>
                        </button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setActiveTab('home')}
                      className="w-full"
                    >
                      Voltar
                    </Button>
                  </div>
                )}

                {activeTab === 'faq' && (
                  <div className="space-y-2">
                    {selectedFaq ? (
                      <div className="space-y-4">
                        <button
                          type="button"
                          onClick={() => setSelectedFaq(null)}
                          className="text-sm text-brand-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm"
                        >
                          ← Voltar para perguntas
                        </button>
                        <h3 className="font-semibold text-ink-900">{selectedFaq.question}</h3>
                        <p className="text-sm text-ink-600 leading-relaxed">{selectedFaq.answer}</p>
                      </div>
                    ) : (
                      <>
                        {FAQS.map(faq => (
                          <button
                            type="button"
                            key={faq.id}
                            onClick={() => {
                              setSelectedFaq(faq);
                              Analytics.track('help_faq_opened', { 
                                faq_id: faq.id,
                                faq_question: faq.question 
                              });
                            }}
                            className="w-full text-left p-3 rounded-lg hover:bg-ink-50 transition-colors border-b border-ink-100 last:border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                          >
                            <p className="font-medium text-ink-900">{faq.question}</p>
                            <p className="text-sm text-ink-500 line-clamp-1 mt-1">{faq.answer}</p>
                          </button>
                        ))}
                        <Button
                          variant="outline"
                          onClick={() => setActiveTab('home')}
                          className="w-full mt-4"
                        >
                          Voltar
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'support' && (
                  <form onSubmit={handleSupportSubmit} className="space-y-4">
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                      <p className="text-xs text-amber-800">
                        ⚠️ Tempo médio de resposta: 24 horas úteis
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="name">Nome</Label>
                      <Input
                        id="name"
                        value={supportForm.name}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Seu nome"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={supportForm.email}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="seu@email.com"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="description">Descrição do problema</Label>
                      <Textarea
                        id="description"
                        value={supportForm.description}
                        onChange={(e) => setSupportForm(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Descreva seu problema em detalhes..."
                        rows={4}
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveTab('home')}
                        className="flex-1"
                      >
                        Voltar
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1"
                      >
                        {isSubmitting ? (
                          'Enviando...'
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" />
                            Enviar
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}