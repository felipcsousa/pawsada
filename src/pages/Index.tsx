import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Heart, Shield, Camera, Calendar } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-surface to-surface-alt">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <Badge className="mb-6 bg-brand-100 text-ink-900 border-0 rounded-full px-4 py-1.5">
              Gestão completa para hotéis pet
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-ink-900 mb-6 text-balance">
              Um lugar seguro para o seu melhor amigo
            </h1>
            <p className="text-lg md:text-xl text-ink-600 mb-8 text-balance">
              Sistema profissional de gestão para hotéis pet. Controle reservas, envie atualizações diárias e ofereça tranquilidade aos tutores.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="rounded-[2rem] h-12 px-8 text-base font-medium shadow-e2 hover:shadow-e3 transition-all"
              >
                <Calendar className="w-5 h-5" />
                Começar agora
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                className="rounded-[2rem] h-12 px-8 text-base font-medium border-ink-200 hover:bg-surface-alt"
              >
                Ver demonstração
              </Button>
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

      {/* Features Section */}
      <section className="py-16 md:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-ink-900 mb-4">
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
                className="p-6 border-ink-200 hover:shadow-e2 transition-all duration-200 rounded-2xl"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-brand-400" />
                </div>
                <h3 className="text-xl font-semibold text-ink-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-ink-600 leading-relaxed">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 md:py-24 bg-surface-alt">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-ink-900 mb-4">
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
                    <p className="text-ink-600">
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
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Pronto para transformar seu hotel pet?
            </h2>
            <p className="text-lg mb-8 opacity-95">
              Comece gratuitamente e descubra como é simples oferecer uma experiência excepcional
            </p>
            <Button
              size="lg"
              className="bg-surface text-brand-600 hover:bg-surface/90 rounded-[2rem] h-12 px-8 text-base font-medium shadow-e3"
            >
              Criar conta gratuita
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-ink-900 text-surface/80">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">
            © 2025 Furry Haven HQ. Cuidado profissional para pets.
          </p>
        </div>
      </footer>
    </div>
  );
};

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
