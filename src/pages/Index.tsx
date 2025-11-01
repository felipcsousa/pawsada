import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Calendar,
  Heart,
  Star,
  ClipboardCheck,
  Camera,
  Bell,
  Shield,
  FileHeart,
  Lock,
  CheckCircle2,
  Smartphone,
  Headphones,
  Globe,
  BarChart3,
  Sparkles,
  Clock,
  Award,
  ChevronDown,
  ArrowRight
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import dashboardMockup from "@/assets/dashboard-mockup.png";
import checkinMockup from "@/assets/checkin-mockup.png";

const Index = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 via-[#FFF5F5] to-surface">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="container mx-auto px-4 py-20 md:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8 animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand-100 rounded-full">
                <Sparkles className="w-4 h-4 text-brand-600" />
                <span className="text-sm font-medium text-brand-700">Tudo em um só lugar</span>
              </div>
              
              <h1 className="font-display text-h1 md:text-h1-lg lg:text-hero font-bold text-ink-900 leading-[1.1] tracking-tight">
                Mais que um sistema. A nova recepção do seu hotel pet.
              </h1>
              
              <p className="text-lg md:text-xl text-ink-600 leading-relaxed max-w-xl font-light">
                Organize reservas, check-ins e encante tutores com o Diário do Pet. Tudo num sistema simples, bonito e pensado pra sua rotina.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  className="rounded-full px-8 shadow-e2 hover:shadow-e3 focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 gap-2 group"
                  asChild
                >
                  <Link to="/auth/signup">
                    Quero testar grátis
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  className="rounded-full px-8 border-2 border-ink-200 hover:border-brand-400 hover:text-brand-600 focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Ver demonstração
                </Button>
              </div>
            </div>

            {/* Right Image - Dashboard Mockup */}
            <div className="relative animate-fade-in animation-delay-200">
              <div className="relative rounded-3xl overflow-hidden shadow-e3">
                <picture>
                  <img 
                    src={dashboardMockup}
                    alt="Dashboard do sistema de gestão para hotéis pet mostrando calendário de reservas com status coloridos e perfis de pets"
                    className="w-full h-auto aspect-[16/9] object-cover"
                    loading="eager"
                  />
                </picture>
              </div>
              {/* Decorative gradient blur */}
              <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-br from-brand-200/40 via-brand-100/30 to-transparent blur-3xl rounded-full" />
            </div>
          </div>
        </div>

        {/* Wave separator */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 48L60 42C120 36 240 24 360 18C480 12 600 12 720 18C840 24 960 36 1080 42C1200 48 1320 48 1380 48L1440 48V80H1380C1320 80 1200 80 1080 80C960 80 840 80 720 80C600 80 480 80 360 80C240 80 120 80 60 80H0V48Z" fill="hsl(var(--surface))" />
          </svg>
        </div>
      </section>

      {/* Social Proof */}
      <section className="bg-surface py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100 mb-3">
                <Calendar className="w-6 h-6 text-brand-600" />
              </div>
              <div className="text-h2 font-bold text-ink-900 tabular-nums">5.000+</div>
              <p className="text-ink-600 font-light">Reservas criadas</p>
            </div>
            
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100 mb-3">
                <Heart className="w-6 h-6 text-brand-600" />
              </div>
              <div className="text-h2 font-bold text-ink-900 tabular-nums">20.000+</div>
              <p className="text-ink-600 font-light">Pets hospedados</p>
            </div>
            
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-100 mb-3">
                <Star className="w-6 h-6 text-brand-600" />
              </div>
              <div className="text-h2 font-bold text-ink-900 tabular-nums">94%</div>
              <p className="text-ink-600 font-light">Dos tutores abrem o Diário</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-surface">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <p className="text-brand-600 font-medium tracking-wide uppercase text-sm">Veja sua operação com clareza</p>
            <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900">
              Tudo que você precisa num só lugar
            </h2>
            <p className="text-lg text-ink-600 max-w-2xl mx-auto font-light">
              Funcionalidades pensadas para o dia a dia do seu hotel pet
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature Cards */}
            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <ClipboardCheck className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Check-in Digital</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Checklist visual com fotos e termo digital no momento da entrada
              </p>
            </Card>

            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <Camera className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Diário do Pet</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Envie fotos e notas personalizadas por link seguro aos tutores
              </p>
            </Card>

            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <Calendar className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Calendário Visual</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Visualize reservas por status com cores e evite overbooking
              </p>
            </Card>

            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <Shield className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Alertas de Vacinas</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Notificações automáticas quando vacinas estiverem vencidas
              </p>
            </Card>

            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <FileHeart className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Cadastro Completo</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Registre alergias, preferências e histórico de cada pet
              </p>
            </Card>

            <Card className="p-8 card-hover-lift rounded-3xl border border-[rgba(17,24,39,0.08)] bg-white shadow-md hover:shadow-lg transition-all duration-[240ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-brand-50 mb-6">
                <Lock className="w-7 h-7 text-brand-600" />
              </div>
              <h3 className="text-h3 font-bold text-ink-900 mb-3">Conformidade LGPD</h3>
              <p className="text-ink-600 font-light leading-relaxed">
                Gestão de consentimentos e exportação de dados inclusos
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Seu dia a dia mais simples Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
            <div className="space-y-8">
              <div>
                <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900 mb-4">
                  Seu dia a dia mais simples, seguro e profissional
                </h2>
                <p className="text-lg text-ink-600 font-light">
                  Transforme a experiência dos tutores e otimize sua operação
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink-900 mb-1">Reservas com 2 cliques</h3>
                    <p className="text-ink-600 font-light">Cadastre pets e confirme hospedagens em segundos</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                    <ClipboardCheck className="w-5 h-5 text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink-900 mb-1">Check-in descomplicado</h3>
                    <p className="text-ink-600 font-light">Checklist visual com tudo que importa na entrada</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                    <Camera className="w-5 h-5 text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink-900 mb-1">Encante com o Diário do Pet</h3>
                    <p className="text-ink-600 font-light">Envie fotos e notas personalizadas por link seguro</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-3xl overflow-hidden shadow-e3 border border-[rgba(17,24,39,0.08)]">
                <img 
                  src={checkinMockup}
                  alt="Tela de check-in do sistema mostrando checklist digital, upload de fotos e assinatura digital"
                  className="w-full h-auto aspect-[3/2] object-cover"
                  loading="lazy"
                />
              </div>
              <div className="absolute -z-10 top-1/2 right-0 w-72 h-72 bg-brand-200/30 blur-3xl rounded-full" />
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24 bg-gradient-to-br from-surface to-brand-50/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900">
              Por que hotéis escolhem?
            </h2>
            <p className="text-lg text-ink-600 max-w-2xl mx-auto font-light">
              Tecnologia profissional sem complicação
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Comece grátis</h3>
                <p className="text-sm text-ink-600 font-light">E escale conforme seu hotel cresce</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Mobile-first</h3>
                <p className="text-sm text-ink-600 font-light">Interface otimizada para tablets na recepção</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Suporte em português</h3>
                <p className="text-sm text-ink-600 font-light">Pensado para hotéis pet brasileiros</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Página pública</h3>
                <p className="text-sm text-ink-600 font-light">Receba pré-reservas do seu site</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Relatórios prontos</h3>
                <p className="text-sm text-ink-600 font-light">Exporte em CSV para análise</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-6 rounded-2xl bg-white/80 backdrop-blur-sm border border-ink-100/50">
              <CheckCircle2 className="w-5 h-5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-ink-900 mb-1">Segurança de dados</h3>
                <p className="text-sm text-ink-600 font-light">Criptografia e backup automático</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonial Section */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900 mb-3">
              O que os hoteizinhos estão dizendo
            </h2>
          </div>

          <Card className="max-w-3xl mx-auto p-8 md:p-12 rounded-3xl border border-[rgba(17,24,39,0.08)] shadow-md bg-gradient-to-br from-white to-brand-50/20">
            <div className="flex items-start gap-4 mb-6">
              {[1,2,3,4,5].map((star) => (
                <Star key={star} className="w-5 h-5 fill-brand-400 text-brand-400" />
              ))}
            </div>
            
            <blockquote className="text-xl md:text-2xl text-ink-800 font-light italic mb-8 leading-relaxed">
              "Comecei usando pra organizar as reservas, mas o que encantou mesmo foi o diário. Os tutores amam receber as fotos todos os dias!"
            </blockquote>
            
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white font-bold text-xl">
                AL
              </div>
              <div>
                <div className="font-bold text-ink-900">Amanda Lopes</div>
                <div className="text-sm text-ink-600 font-light">Hotel Patinhas Felizes, São Paulo</div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Impact Numbers Section */}
      <section className="py-24 bg-gradient-to-br from-brand-600 to-brand-400 text-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center space-y-3">
              <div className="text-6xl md:text-7xl font-bold tabular-nums">+5.000</div>
              <p className="text-xl font-light text-brand-50">Reservas criadas</p>
            </div>

            <div className="text-center space-y-3">
              <div className="text-6xl md:text-7xl font-bold tabular-nums">+20.000</div>
              <p className="text-xl font-light text-brand-50">Pets hospedados</p>
            </div>

            <div className="text-center space-y-3">
              <div className="text-6xl md:text-7xl font-bold tabular-nums">94%</div>
              <p className="text-xl font-light text-brand-50">Abrem o Diário no mesmo dia</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 bg-surface">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900">
              Comece a usar em 3 passos
            </h2>
            <p className="text-lg text-ink-600 max-w-2xl mx-auto font-light">
              Configure em minutos e comece a operar
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-100 text-brand-600 font-bold text-2xl mb-4">
                1
              </div>
              <h3 className="text-h3 font-bold text-ink-900">Crie sua conta</h3>
              <p className="text-ink-600 font-light">Personalize o nome do hotel e configure baias</p>
            </div>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-100 text-brand-600 font-bold text-2xl mb-4">
                2
              </div>
              <h3 className="text-h3 font-bold text-ink-900">Cadastre pets</h3>
              <p className="text-ink-600 font-light">Configure regras de hospedagem e vacinas obrigatórias</p>
            </div>

            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-100 text-brand-600 font-bold text-2xl mb-4">
                3
              </div>
              <h3 className="text-h3 font-bold text-ink-900">Comece a operar</h3>
              <p className="text-ink-600 font-light">Check-ins, reservas e diários em tempo real</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="font-display text-h2 md:text-h2-lg font-bold text-ink-900 mb-3">
                Perguntas frequentes
              </h2>
              <p className="text-lg text-ink-600 font-light">
                Tudo que você precisa saber
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  q: "O sistema é gratuito?",
                  a: "Sim! Oferecemos um plano gratuito para começar. Conforme seu hotel cresce, você pode escolher planos com mais recursos."
                },
                {
                  q: "É preciso instalar alguma coisa?",
                  a: "Não! O sistema funciona 100% na nuvem. Basta acessar pelo navegador de qualquer dispositivo - computador, tablet ou celular."
                },
                {
                  q: "Funciona para hotéis pequenos?",
                  a: "Com certeza! O sistema foi pensado para hotéis de todos os tamanhos. Desde pequenos hotéis familiares até redes maiores."
                },
                {
                  q: "Tem suporte humano em português?",
                  a: "Sim! Nossa equipe de suporte está disponível em português por chat, e-mail e WhatsApp para te ajudar sempre que precisar."
                }
              ].map((faq, index) => (
                <div key={index} className="border border-ink-100 rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="w-full flex items-center justify-between p-6 text-left hover:bg-surface/50 transition-colors focus-visible:outline-brand-400 focus-visible:outline-2"
                  >
                    <span className="font-semibold text-ink-900 pr-4">{faq.q}</span>
                    <ChevronDown className={`w-5 h-5 text-ink-400 flex-shrink-0 transition-transform ${openFaq === index ? 'rotate-180' : ''}`} />
                  </button>
                  {openFaq === index && (
                    <div className="px-6 pb-6 text-ink-600 font-light leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-brand-600 to-brand-400 text-white relative overflow-hidden">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="font-display text-h2 md:text-h2-lg font-bold mb-4">
            Pronto pra transformar seu hotel pet?
          </h2>
          <p className="text-lg md:text-xl mb-2 max-w-2xl mx-auto opacity-90 font-light">
            Comece gratuitamente e descubra como é simples oferecer uma experiência excepcional
          </p>
          <p className="text-sm mb-8 opacity-75 font-light">
            Sem cartão. Cancele quando quiser.
          </p>
          <Button 
            size="lg" 
            variant="outline"
            className="rounded-full px-10 py-6 bg-white text-brand-600 hover:bg-brand-50 border-0 shadow-e3 text-lg font-semibold focus-visible:outline-white focus-visible:outline-2 focus-visible:outline-offset-2 gap-2 group"
            asChild
          >
            <Link to="/auth/signup">
              Criar conta grátis
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </Button>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-800/20 rounded-full blur-3xl" />
      </section>

      {/* Footer */}
      <footer className="bg-ink-900 text-ink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div>
              <h3 className="font-bold text-white mb-4">Produto</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Recursos</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Preços</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Demonstração</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-white mb-4">Empresa</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Sobre</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Contato</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-white mb-4">Suporte</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Central de ajuda</a></li>
                <li><a href="#faq" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">FAQ</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded" aria-label="Fale conosco no WhatsApp">WhatsApp</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-bold text-white mb-4">Legal</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="/privacy" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Privacidade</a></li>
                <li><a href="/terms" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">Termos de Uso</a></li>
                <li><a href="#" className="hover:text-white transition-colors font-light focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 rounded">LGPD</a></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-ink-700 text-center text-sm text-ink-400">
            <p className="font-light">&copy; {new Date().getFullYear()} Furry Haven HQ. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
