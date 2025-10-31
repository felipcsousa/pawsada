import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Heart, Shield, Camera, Calendar, Users, Star, TrendingUp } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-surface to-surface-alt">
        <div className="container mx-auto px-4 py-12 md:py-20">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center max-w-7xl mx-auto">
            {/* Left: Content */}
            <div className="text-center lg:text-left">
              <Badge className="mb-6 bg-brand-100 text-ink-900 border-0 rounded-full px-4 py-1.5 inline-block">
                Gestão completa para hotéis pet
              </Badge>
              <h1 className="font-display text-hero md:text-hero-lg font-bold text-ink-900 mb-6 text-balance tracking-tight">
                Um lugar seguro para o seu melhor amigo
              </h1>
              <p className="text-lg md:text-xl text-ink-600 mb-8 text-balance leading-relaxed">
                Sistema profissional de gestão para hotéis pet. Controle reservas, envie atualizações diárias e ofereça tranquilidade aos tutores.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button 
                  size="lg" 
                  className="rounded-[2rem] h-12 px-8 text-base font-medium shadow-e2 hover:shadow-e3 transition-all focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <Calendar className="w-5 h-5" />
                  Começar agora
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="rounded-[2rem] h-12 px-8 text-base font-medium border-ink-200 hover:bg-surface-alt focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Ver demonstração
                </Button>
              </div>
            </div>

            {/* Right: Hero Image */}
            <div className="order-first lg:order-last">
              <div className="relative aspect-[3/2] rounded-2xl overflow-hidden shadow-e3">
                <picture>
                  <source 
                    type="image/webp" 
                    srcSet="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=640&auto=format&fit=crop&q=80 640w,
                            https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=1024&auto=format&fit=crop&q=80 1024w,
                            https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=1280&auto=format&fit=crop&q=80 1280w"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <img 
                    src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=1024&auto=format&fit=crop&q=80" 
                    alt="Cachorro feliz em ambiente de hotel pet moderno e acolhedor com iluminação natural"
                    className="w-full h-full object-cover"
                    loading="eager"
                    width="1024"
                    height="683"
                  />
                </picture>
              </div>
            </div>
          </div>
        </div>

        {/* Wave decoration */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-background">
          <svg
            className="absolute bottom-0 w-full h-16"
            preserveAspectRatio="none"
            viewBox="0 0 1440 48"
            fill="none"
          >
            <path
              d="M0 48h1440V0c-360 48-720 48-1080 0C240 48 120 48 0 0v48z"
              fill="currentColor"
              className="text-background"
            />
          </svg>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-12 md:py-16 bg-background border-b border-[rgba(17,24,39,0.08)]">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto text-center">
            {socialProof.map((stat, index) => (
              <div key={index} className="flex flex-col items-center">
                <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center mb-3">
                  <stat.icon className="w-6 h-6 text-brand-400" />
                </div>
                <div className="text-4xl md:text-5xl font-bold text-ink-900 mb-2 tabular-nums font-display">
                  {stat.value}
                </div>
                <p className="text-ink-600 text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h2 className="font-display text-h2-lg md:text-4xl font-bold text-ink-900 mb-4 tracking-tight">
              Tudo que você precisa em um só lugar
            </h2>
            <p className="text-lg text-ink-600">
              Ferramentas profissionais para elevar o cuidado e a confiança dos tutores
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="p-6 border-[rgba(17,24,39,0.08)] hover:shadow-e2 card-hover-lift rounded-2xl"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-brand-400" />
                </div>
                <h3 className="text-h3 font-semibold text-ink-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-ink-600 leading-relaxed text-small">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>

          {/* Price Badge */}
          <div className="text-center mt-12">
            <Badge className="bg-success/10 text-success border-0 rounded-full px-6 py-2 text-base font-medium">
              <span className="tabular-nums">A partir de R$ 80</span>/dia por pet
            </Badge>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 md:py-24 bg-surface-alt">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="font-display text-h2-lg md:text-4xl font-bold text-ink-900 mb-4 tracking-tight">
                Por que hotéis pet escolhem Furry Haven HQ?
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
                      <Check className="w-5 h-5 text-success" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-ink-900 mb-1">
                      {benefit.title}
                    </h3>
                    <p className="text-ink-600 text-small leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-gradient-to-br from-brand-400 to-brand-600">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center text-surface">
            <h2 className="font-display text-h2-lg md:text-4xl font-bold mb-6 tracking-tight">
              Pronto para transformar seu hotel pet?
            </h2>
            <p className="text-lg mb-3 opacity-95">
              Comece gratuitamente e descubra como é simples oferecer uma experiência excepcional
            </p>
            <p className="text-sm mb-8 opacity-80">
              Sem cartão. Cancele quando quiser.
            </p>
            <Button
              size="lg"
              className="bg-surface text-brand-600 hover:bg-surface/90 rounded-[2rem] h-12 px-8 text-base font-medium shadow-e3 focus-visible:outline-surface focus-visible:outline-2 focus-visible:outline-offset-2 min-h-[44px] min-w-[44px]"
            >
              Criar conta gratuita
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-ink-900 text-surface/80">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
              <div>
                <h4 className="font-semibold text-surface mb-4 text-sm">Produto</h4>
                <ul className="space-y-2 text-small">
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Recursos</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Preços</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Demonstração</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-surface mb-4 text-sm">Empresa</h4>
                <ul className="space-y-2 text-small">
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Sobre</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Blog</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Contato</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-surface mb-4 text-sm">Suporte</h4>
                <ul className="space-y-2 text-small">
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Central de ajuda</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">FAQ</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">WhatsApp</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-surface mb-4 text-sm">Legal</h4>
                <ul className="space-y-2 text-small">
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Privacidade</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">Termos de Uso</a></li>
                  <li><a href="#" className="hover:text-surface transition-colors focus-visible:outline-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2">LGPD</a></li>
                </ul>
              </div>
            </div>
            <div className="border-t border-surface/20 pt-8 text-center">
              <p className="text-small">
                © 2025 Furry Haven HQ. Cuidado profissional para pets.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const socialProof = [
  {
    icon: Users,
    value: "300+",
    label: "Pets hospedados com segurança",
  },
  {
    icon: Star,
    value: "4.9",
    label: "Avaliação média dos tutores",
  },
  {
    icon: TrendingUp,
    value: "50+",
    label: "Hotéis usando o sistema",
  },
];

const features = [
  {
    icon: Calendar,
    title: "Agenda inteligente",
    description: "Visualize reservas por status, evite overbooking e gerencie check-ins com facilidade.",
  },
  {
    icon: Camera,
    title: "Diário do pet",
    description: "Envie fotos e atualizações diárias aos tutores por link seguro. Tranquilidade garantida.",
  },
  {
    icon: Shield,
    title: "Controle de vacinas",
    description: "Alertas automáticos para vacinas vencidas. Segurança para todos os hóspedes.",
  },
  {
    icon: Heart,
    title: "Cadastro completo",
    description: "Registre alergias, preferências e histórico médico de cada pet com segurança.",
  },
  {
    icon: Check,
    title: "Check-in/out digital",
    description: "Checklist visual com fotos no momento da entrada e saída. Transparência total.",
  },
  {
    icon: Shield,
    title: "Conformidade LGPD",
    description: "Gestão de consentimentos, exportação de dados e logs de auditoria inclusos.",
  },
];

const benefits = [
  {
    title: "Sem custos iniciais",
    description: "Comece gratuitamente e escale conforme seu hotel cresce.",
  },
  {
    title: "Mobile-first",
    description: "Interface otimizada para tablets e celulares, perfeita para a recepção.",
  },
  {
    title: "Suporte em português",
    description: "Desenvolvido pensando em hotéis pet brasileiros.",
  },
  {
    title: "Página pública inclusa",
    description: "Receba pré-reservas direto do seu site personalizado.",
  },
  {
    title: "Relatórios prontos",
    description: "Exporte dados em CSV para análise ou integração contábil.",
  },
  {
    title: "Segurança de dados",
    description: "Criptografia e backup automático. Seus dados sempre protegidos.",
  },
];

export default Index;
