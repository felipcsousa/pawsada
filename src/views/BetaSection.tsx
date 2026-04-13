"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles,
  Zap,
  Headphones,
  CheckCircle2,
  Loader2,
  Rocket,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const BENEFITS = [
  {
    icon: Rocket,
    title: "Acesso Antecipado",
    description:
      "Seja o primeiro a usar as novas funcionalidades antes de todo mundo.",
  },
  {
    icon: Sparkles,
    title: "Preço Especial",
    description:
      "Ganhe 50% de desconto vitalício no plano Profissional por participar do beta.",
  },
  {
    icon: Headphones,
    title: "Suporte Prioritário",
    description:
      "Canal direto com a equipe de desenvolvimento para tirar dúvidas e dar feedback.",
  },
  {
    icon: Zap,
    title: "Influencie o Produto",
    description:
      "Suas sugestões podem virar funcionalidades reais no Pawsada.",
  },
];

const HOTEL_SIZES = [
  { value: "small", label: "Pequeno (até 10 pets)" },
  { value: "medium", label: "Médio (11-30 pets)" },
  { value: "large", label: "Grande (31+ pets)" },
];

export function BetaSection() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    hotelName: "",
    hotelSize: "",
    whatsapp: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { error } = await supabase.from("beta_interests").insert({
        full_name: formData.fullName,
        email: formData.email,
        hotel_name: formData.hotelName,
        hotel_size: formData.hotelSize,
        whatsapp: formData.whatsapp || null,
        message: formData.message || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("Este email já está cadastrado no programa beta.");
        } else {
          throw error;
        }
      } else {
        setIsSuccess(true);
        toast.success("Inscrição realizada com sucesso! Entraremos em contato em breve.");
      }
    } catch (error) {
      console.error("Error submitting beta interest:", error);
      toast.error("Erro ao enviar inscrição. Tente novamente mais tarde.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  if (isSuccess) {
    return (
      <section id="beta" className="py-24 bg-brand-600">
        <div className="container mx-auto px-4">
          <Card className="max-w-2xl mx-auto p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-3xl font-bold text-ink-900 mb-4">
              Inscrição Confirmada!
            </h3>
            <p className="text-lg text-ink-600 mb-6">
              Obrigado por se inscrever no programa beta do Pawsada. Nossa equipe
              analisará sua inscrição e entrará em contato em breve.
            </p>
            <p className="text-sm text-ink-500">
              Enviaremos mais informações para {formData.email}
            </p>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section id="beta" className="py-24 bg-brand-600 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-white blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full bg-white blur-3xl"></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm mb-6">
            <Sparkles className="w-4 h-4 text-brand-100" />
            <span className="text-sm font-medium text-white/90">
              Vagas Limitadas
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-white font-display mb-6">
            Programa Beta Pawsada
          </h2>
          <p className="text-xl text-brand-50 font-light">
            Seja um dos primeiros a experimentar o futuro da gestão de hotéis pet.
            Inscreva-se agora e garanta benefícios exclusivos.
          </p>
        </div>

        {/* Benefits Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 max-w-6xl mx-auto">
          {BENEFITS.map((benefit) => (
            <Card
              key={benefit.title}
              className="p-6 bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/20 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-4">
                <benefit.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">
                {benefit.title}
              </h3>
              <p className="text-sm text-brand-100 leading-relaxed">
                {benefit.description}
              </p>
            </Card>
          ))}
        </div>

        {/* Form Card */}
        <Card className="max-w-2xl mx-auto p-8 md:p-12">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-ink-900 mb-2">
              Inscreva-se no Beta
            </h3>
            <p className="text-ink-500">
              Preencha seus dados abaixo para participar do programa.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">
                  Nome completo <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fullName"
                  name="fullName"
                  placeholder="Seu nome"
                  required
                  value={formData.fullName}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="seu@email.com"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="hotelName">
                  Nome do hotel <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="hotelName"
                  name="hotelName"
                  placeholder="Hotel Pet Feliz"
                  required
                  value={formData.hotelName}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hotelSize">
                  Tamanho do hotel <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.hotelSize}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, hotelSize: value }))
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tamanho" />
                  </SelectTrigger>
                  <SelectContent>
                    {HOTEL_SIZES.map((size) => (
                      <SelectItem key={size.value} value={size.value}>
                        {size.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="whatsapp">WhatsApp (opcional)</Label>
              <Input
                id="whatsapp"
                name="whatsapp"
                type="tel"
                placeholder="(11) 99999-9999"
                value={formData.whatsapp}
                onChange={handleInputChange}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">
                Por que você quer participar? (opcional)
              </Label>
              <Textarea
                id="message"
                name="message"
                placeholder="Conte-nos um pouco sobre seu interesse no programa beta..."
                rows={4}
                value={formData.message}
                onChange={handleInputChange}
              />
            </div>

            <Button
              type="submit"
              className="w-full h-14 rounded-full bg-brand-600 hover:bg-brand-700 text-base font-semibold"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 w-5 h-5 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 w-5 h-5" />
                  Quero Participar do Beta
                </>
              )}
            </Button>

            <p className="text-xs text-center text-ink-400">
              Ao se inscrever, você concorda com nossos{" "}
              <a
                href="/beta-terms"
                className="text-brand-600 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Termos de Uso do Programa Beta
              </a>
              .
            </p>
          </form>
        </Card>
      </div>
    </section>
  );
}
