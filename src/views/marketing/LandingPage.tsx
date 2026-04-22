
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import {
  Calendar,
  Heart,
  Star,
  ClipboardCheck,
  Camera,
  Shield,
  FileHeart,
  Lock,
  CheckCircle2,
  Clock,
  ArrowRight,
  PlayCircle,
  Check,
  Zap
} from "lucide-react";
import dynamic from "next/dynamic";
import { type FaqItem } from "@/views/marketing/LandingFaq";
import { BetaSection } from "@/views/marketing/BetaProgramSection";
import { BETA_FAQS } from "@/views/marketing/data/betaFaqs";
import dashboardMockup from "@/assets/dashboard-mockup.png";
import checkinMockup from "@/assets/checkin-mockup.png";

// Optimize initial load by lazy loading the FAQ section (below the fold)
const LandingFaq = dynamic(() => import("@/views/marketing/LandingFaq").then((mod) => mod.LandingFaq));

const FAQS: FaqItem[] = [
  {
    q: "O check-in digital funciona offline?",
    a: "O sistema salva os dados localmente se a internet cair e sincroniza assim que a conexão voltar.",
  },
  {
    q: "Posso testar antes de assinar?",
    a: "Sim! Oferecemos 14 dias grátis com acesso a todas as funcionalidades premium, sem necessidade de cartão de crédito.",
  },
  {
    q: "Como funciona o envio do diário?",
    a: "Com um clique, você gera um link único e seguro que pode ser enviado via WhatsApp para o tutor acompanhar fotos e vídeos.",
  },
];

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-surface font-sans selection:bg-brand-100">
      <Navbar />

      <main id="main-content">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-12 lg:pt-40 lg:pb-32 bg-brand-600">
        {/* Background Patterns */}
        <div className="absolute inset-0 z-0 opacity-10">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-white blur-3xl"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto space-y-8">

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm animate-fade-in">
              <span className="flex h-2 w-2 rounded-full bg-success"></span>
              <span className="text-sm font-medium text-white/90">Novo: Programa Beta aberto</span>
              <a href="#beta" className="text-xs bg-white/20 hover:bg-white/30 text-white px-2 py-0.5 rounded-full transition-colors">
                Saiba mais →
              </a>
            </div>

            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.1] tracking-tight animate-fade-in animation-delay-100">
              A nova recepção do seu <br className="hidden md:block" />
              <span className="text-brand-100">Hotel Pet e Creche</span>
            </h1>

            <p className="text-lg md:text-xl text-brand-50 max-w-2xl font-light leading-relaxed animate-fade-in animation-delay-200">
              Organize reservas, check-ins e encante tutores com o Diário do Pet. Tudo num sistema simples, bonito e pensado pra sua rotina.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-fade-in animation-delay-300">
              <Button
                size="lg"
                className="h-14 px-8 rounded-full bg-white text-brand-600 hover:bg-brand-50 text-base font-semibold shadow-[0_4px_14px_0_rgba(0,0,0,0.1)] transition-transform hover:-translate-y-0.5"
                asChild
              >
                <a href="#beta">
                  Participar do Beta
                  <ArrowRight className="ml-2 w-5 h-5" />
                </a>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-14 px-8 rounded-full border-2 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white hover:border-white/40 text-base font-semibold backdrop-blur-sm transition-transform hover:-translate-y-0.5"
                asChild
              >
                <a href="/auth/signup">
                  <PlayCircle className="mr-2 w-5 h-5" />
                  Começar Grátis
                </a>
              </Button>
            </div>
          </div>

          {/* Hero Image / Dashboard Preview */}
          <div className="mt-10 lg:mt-20 relative max-w-5xl mx-auto animate-fade-in animation-delay-500">
            <div className="rounded-3xl p-2 bg-white/10 backdrop-blur-sm border border-white/20 shadow-2xl">
              <div className="rounded-2xl overflow-hidden bg-surface aspect-[16/9] relative">
                <Image
                  src={dashboardMockup}
                  alt="Pawsada Dashboard"
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 74vw"
                  className="object-cover"
                  priority
                  placeholder="blur"
                />
                {/* Floating Cards simulating the reference design style */}
                <div className="absolute -left-4 md:-left-12 top-1/4 p-4 bg-white rounded-2xl shadow-xl max-w-[200px] hidden md:block animate-fade-in animation-delay-700">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-brand-600 fill-brand-600" />
                    </div>
                    <div>
                      <div className="text-xs text-ink-400">Status</div>
                      <div className="text-sm font-bold text-ink-900">Check-in OK</div>
                    </div>
                  </div>
                </div>

                <div className="absolute -right-4 md:-right-12 bottom-1/4 p-4 bg-white rounded-2xl shadow-xl max-w-[200px] hidden md:block animate-fade-in animation-delay-700">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                      <ClipboardCheck className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <div className="text-xs text-ink-400">Total Hoje</div>
                      <div className="text-sm font-bold text-ink-900">12 Entradas</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Advantages Grid (Using the logic of 'The Advantages using our service') */}
      <section id="features" className="py-24 bg-surface relative z-10">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-brand-600 font-semibold tracking-wider text-sm uppercase">Recursos Principais</span>
            <h2 className="mt-3 text-3xl md:text-4xl font-bold text-ink-900 font-display">Tudo que seu hotel precisa</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="group p-6 rounded-3xl bg-white border border-ink-100 hover:border-brand-200 hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-2">Agenda Visual</h3>
              <p className="text-ink-500 text-sm leading-relaxed">
                Visualize todas as reservas por cores e status em um calendário intuitivo.
              </p>
            </div>

            <div className="group p-6 rounded-3xl bg-white border border-ink-100 hover:border-brand-200 hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Camera className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-2">Diário do Pet</h3>
              <p className="text-ink-500 text-sm leading-relaxed">
                Envie fotos e atualizações em tempo real para os tutores via WhatsApp.
              </p>
            </div>

            <div className="group p-6 rounded-3xl bg-white border border-ink-100 hover:border-brand-200 hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Shield className="w-6 h-6 text-amber-600" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-2">Vacinas em Dia</h3>
              <p className="text-ink-500 text-sm leading-relaxed">
                Controle automático de vacinas e alertas de vencimento no check-in.
              </p>
            </div>

            <div className="group p-6 rounded-3xl bg-white border border-ink-100 hover:border-brand-200 hover:shadow-xl transition-all duration-300">
              <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <FileHeart className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-2">Ficha Completa</h3>
              <p className="text-ink-500 text-sm leading-relaxed">
                Histórico de saúde, comportamento e preferências de cada hóspede.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Feature Highlights (Zig-Zag) */}
      <section className="py-20 bg-brand-50/50">
        <div className="container mx-auto px-4">

          {/* Item 1 */}
          <div className="grid lg:grid-cols-2 gap-16 items-center mb-24">
            <div className="order-2 lg:order-1 relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white">
                <Image
                  src={checkinMockup}
                  alt="Check-in Digital"
                  width={checkinMockup.width}
                  height={checkinMockup.height}
                  sizes="(max-width: 768px) 100vw, 45vw"
                  className="w-full h-auto"
                  placeholder="blur"
                />
              </div>
              {/* Decorative blob */}
              <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-blue-200/30 blur-3xl rounded-full" />
            </div>
            <div className="order-1 lg:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium">
                <ClipboardCheck className="w-4 h-4" />
                Check-in Digital
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-ink-900 font-display">
                Receba os pets com <br />agilidade e segurança
              </h2>
              <p className="text-lg text-ink-600 leading-relaxed font-light">
                Esqueça as pranchetas. Faça o checklist de entrada com fotos, marque pertences e colete a assinatura digital do tutor ali mesmo, no tablet ou celular.
              </p>
              <ul className="space-y-4 pt-4">
                {[
                  "Checklist visual de saúde",
                  "Fotos de pertences e machucados",
                  "Assinatura digital do termo",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-ink-800">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button variant="link" className="text-brand-600 p-0 h-auto font-semibold hover:text-brand-700 mt-4 group" asChild>
                <a href="#features">
                  Saiba mais sobre o Check-in <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </Button>
            </div>
          </div>

          {/* Item 2 */}
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-700 rounded-lg text-sm font-medium">
                <Heart className="w-4 h-4" />
                Experiência do Cliente
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-ink-900 font-display">
                Mantenha os tutores <br />conectados e tranquilos
              </h2>
              <p className="text-lg text-ink-600 leading-relaxed font-light">
                O Diário do Pet permite enviar atualizações diárias de forma profissional. O tutor recebe um link seguro para ver as fotos e novidades do dia.
              </p>
              <ul className="space-y-4 pt-4">
                {[
                  "Sem instalar app para o tutor",
                  "Notificações automáticas via WhatsApp",
                  "Histórico de hospedagens anteriores",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-ink-800">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="relative rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white transform lg:rotate-2 hover:rotate-0 transition-transform duration-500">
                <Image
                  src={dashboardMockup}
                  alt="Diário do Pet"
                  width={dashboardMockup.width}
                  height={dashboardMockup.height}
                  sizes="(max-width: 768px) 100vw, 45vw"
                  className="w-full h-auto"
                  placeholder="blur"
                />
              </div>
              <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-brand-200/30 blur-3xl rounded-full" />
            </div>
          </div>

        </div>
      </section>

      {/* 3.5 Beta Program Section */}
      <BetaSection />

      {/* 4. Stats Section */}
      <section className="py-24 bg-white border-y border-ink-100">
        <div className="container mx-auto px-4">
          <div className="text-start md:text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-2xl font-bold text-ink-900 mb-4">Números que geram confiança</h2>
            <p className="text-ink-500">Junte-se a centenas de hotéis que já modernizaram sua gestão.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            <div className="space-y-2 text-center">
              <div className="text-4xl md:text-5xl font-bold text-brand-600 tabular-nums">5k+</div>
              <p className="text-sm font-medium text-ink-500 uppercase tracking-wide">Reservas</p>
            </div>
            <div className="space-y-2 text-center">
              <div className="text-4xl md:text-5xl font-bold text-brand-600 tabular-nums">20k+</div>
              <p className="text-sm font-medium text-ink-500 uppercase tracking-wide">Pets</p>
            </div>
            <div className="space-y-2 text-center">
              <div className="text-4xl md:text-5xl font-bold text-brand-600 tabular-nums">98%</div>
              <p className="text-sm font-medium text-ink-500 uppercase tracking-wide">Satisfação</p>
            </div>
            <div className="space-y-2 text-center">
              <div className="text-4xl md:text-5xl font-bold text-brand-600 tabular-nums">24/7</div>
              <p className="text-sm font-medium text-ink-500 uppercase tracking-wide">Suporte</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Testimonial */}
      <section className="py-24 bg-surface overflow-hidden">
        <div className="container mx-auto px-4">
          {/* Simple centered testimonial */}
          <div className="max-w-4xl mx-auto text-center space-y-8 relative">
            <div className="inline-flex text-brand-300">
              {[1, 2, 3, 4, 5].map(i => <Star key={i} className="w-6 h-6 fill-current" />)}
            </div>
            <h2 className="text-3xl md:text-5xl font-display font-bold text-ink-900 leading-tight">
              "O Pawsada mudou a forma como gerenciamos tudo aqui. Os tutores ficam encantados com o Check-in e o Diário."
            </h2>
            <div className="flex items-center justify-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-lg">AL</div>
              <div className="text-left">
                <div className="font-bold text-ink-900">Amanda Lopes</div>
                <div className="text-sm text-ink-500">Proprietária, Hotel Patinhas Felizes</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section - ADDED */}
      <section id="pricing" className="py-24 bg-brand-50/30">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-ink-900 font-display mb-4">
              Planos para todos os tamanhos
            </h2>
            <p className="text-lg text-ink-600 font-light">
              Comece grátis e escale conforme seu hotel cresce. Sem surpresas.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Free Plan */}
            <Card className="p-8 rounded-3xl border-ink-100 hover:shadow-xl transition-shadow bg-white relative">
              <h3 className="text-xl font-bold text-ink-900 mb-2">Iniciante</h3>
              <div className="text-4xl font-bold text-ink-900 mb-6 font-display">
                R$ 0 <span className="text-base font-normal text-ink-500">/mês</span>
              </div>
              <p className="text-sm text-ink-500 mb-8">Para pequenos hotéis ou quem está começando agora.</p>
              <Button variant="outline" className="w-full rounded-full font-bold mb-8 border-ink-200">
                Começar Grátis
              </Button>
              <ul className="space-y-3 text-sm text-ink-700">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Até 10 pets ativos</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Agenda de Reservas</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Fichas de Cadastro</li>
                <li className="flex items-center gap-2 opacity-50"><Check className="w-4 h-4" /> Diário do Pet</li>
              </ul>
            </Card>

            {/* Pro Plan (Best Value) */}
            <Card className="p-8 rounded-3xl border-brand-200 hover:shadow-xl transition-shadow bg-white relative ring-2 ring-brand-400 md:transform md:scale-105 z-10">
              <div className="absolute top-0 right-0 bg-brand-600 text-white text-xs font-bold px-4 py-1.5 rounded-bl-xl rounded-tr-2xl">
                MAIS POPULAR
              </div>
              <h3 className="text-xl font-bold text-ink-900 mb-2">Profissional</h3>
              <div className="text-4xl font-bold text-ink-900 mb-6 font-display">
                R$ 89 <span className="text-base font-normal text-ink-500">/mês</span>
              </div>
              <p className="text-sm text-ink-500 mb-8">Tudo que você precisa para crescer com qualidade.</p>
              <Button className="w-full rounded-full font-bold mb-8 bg-brand-600 hover:bg-brand-700">
                Testar 14 dias grátis
              </Button>
              <ul className="space-y-3 text-sm text-ink-700">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-brand-600" /> Até 80 pets ativos</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-brand-600" /> Tudo do Grátis</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-brand-600" /> Diário do Pet Ilimitado</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-brand-600" /> Check-in Digital</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-brand-600" /> Whatsapp Reminder</li>
              </ul>
            </Card>

            {/* Enterprise Plan */}
            <Card className="p-8 rounded-3xl border-ink-100 hover:shadow-xl transition-shadow bg-white relative">
              <h3 className="text-xl font-bold text-ink-900 mb-2">Ilimitado</h3>
              <div className="text-4xl font-bold text-ink-900 mb-6 font-display">
                R$ 199 <span className="text-base font-normal text-ink-500">/mês</span>
              </div>
              <p className="text-sm text-ink-500 mb-8">Para grandes operações que precisam de escala.</p>
              <Button variant="outline" className="w-full rounded-full font-bold mb-8 border-ink-200" asChild>
                <a href="mailto:suporte@pawsada.com.br">Falar com consultor</a>
              </Button>
              <ul className="space-y-3 text-sm text-ink-700">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Pets Ilimitados</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Tudo do Profissional</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Múltiplos Usuários</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Financeiro Completo</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> API de Integração</li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ Beta Section */}
      <section id="faq-beta" className="py-24 bg-brand-50/50">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-12 max-w-6xl mx-auto">
            <div className="lg:col-span-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-brand-100 text-brand-700 rounded-lg text-sm font-medium mb-4">
                <Zap className="w-4 h-4" />
                Programa Beta
              </div>
              <h2 className="text-3xl font-bold text-ink-900 mb-4 font-display">Dúvidas sobre o Beta</h2>
              <p className="text-ink-600 mb-6">
                Tire suas dúvidas sobre como funciona o programa beta do Pawsada.
              </p>
            </div>

            <div className="lg:col-span-2">
              <LandingFaq faqs={BETA_FAQS} />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-12 max-w-6xl mx-auto">
            <div className="lg:col-span-1">
              <h2 className="text-3xl font-bold text-ink-900 mb-4 font-display">Dúvidas Comuns</h2>
              <p className="text-ink-600 mb-6">
                Não encontrou sua resposta? <a href="mailto:suporte@pawsada.com.br" className="text-brand-600 font-semibold hover:underline">Entre em contato</a>.
              </p>
            </div>

            <div className="lg:col-span-2">
              <LandingFaq faqs={FAQS} />
            </div>
          </div>
        </div>
      </section>

      {/* 6. CTA Banner */}
      <section className="py-12 px-4">
        <div className="container mx-auto">
          <div className="bg-ink-900 rounded-[2.5rem] p-12 md:p-20 text-center relative overflow-hidden">
            {/* Background glows */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand-500/20 blur-[100px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-500/10 blur-[100px] rounded-full pointer-events-none"></div>

            <div className="relative z-10 max-w-3xl mx-auto space-y-8">
              <h2 className="text-4xl md:text-5xl font-bold text-white font-display">
                Modernize seu hotel hoje mesmo
              </h2>
              <p className="text-xl text-ink-200 font-light">
                Junte-se a gestores que estão economizando tempo e encantando clientes.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Button
                  size="lg"
                  className="h-14 px-8 rounded-full bg-brand-600 hover:bg-brand-500 text-white text-base font-semibold shadow-xl hover:shadow-2xl transition-all"
                  asChild
                >
                  <a href="/auth/signup">
                    Criar conta grátis
                  </a>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 px-8 rounded-full border-ink-700 text-white hover:bg-ink-800 hover:text-white text-base font-semibold"
                  asChild
                >
                  <a href="mailto:suporte@pawsada.com.br">Falar com consultor</a>
                </Button>
              </div>
              <p className="text-ink-400 text-sm mt-8">
                Sem cartão de crédito • Cancele quando quiser
              </p>
            </div>
          </div>
        </div>
      </section>

      </main>

      {/* Footer (Simplified) */}
      <footer className="py-12 bg-surface text-center text-ink-400 text-sm">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6 border-t border-ink-100 pt-12">
          <div className="flex items-center gap-2 font-bold text-ink-900 text-xl">
            <div className="w-8 h-8 rounded-lg bg-brand-600"></div>
            Pawsada
          </div>

          <div className="flex gap-8">
            <a href="#features" className="hover:text-brand-600 transition-colors">Recursos</a>
            <a href="#pricing" className="hover:text-brand-600 transition-colors">Preços</a>
            <a href="#faq" className="hover:text-brand-600 transition-colors">FAQ</a>
          </div>

          <div>
            &copy; {new Date().getFullYear()} Pawsada Inc.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
