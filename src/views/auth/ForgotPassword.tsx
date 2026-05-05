import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Loader2, Mail, CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { resetPasswordForEmail } from "@/domains/platform/auth";

const forgotPasswordSchema = z.object({
  email: z.string().email("E-mail inválido").max(255, "E-mail muito longo")
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPassword() {
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");
  const { toast } = useToast();
  
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onChange"
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);
    
    try {
      await resetPasswordForEmail(data.email);
      setSentEmail(data.email);
      setEmailSent(true);
      toast({
        title: "E-mail enviado!",
        description: "Verifique sua caixa de entrada para redefinir a senha."
      });
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao solicitar redefinição de senha no Supabase:", error);
      }
      toast({
        title: "Não foi possível enviar o e-mail",
        description: error instanceof Error ? error.message : "Tente novamente em alguns instantes.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setIsLoading(true);
    try {
      await resetPasswordForEmail(sentEmail);
      toast({
        title: "E-mail reenviado!",
        description: "Verifique sua caixa de entrada novamente."
      });
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao reenviar e-mail de recuperação:", error);
      }
      toast({
        title: "Não foi possível reenviar o e-mail",
        description: error instanceof Error ? error.message : "Tente novamente em alguns instantes.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title={emailSent ? "E-mail enviado!" : "Esqueceu sua senha?"}
      subtitle={emailSent ? "Verifique sua caixa de entrada" : "Sem problemas! Vamos te ajudar a recuperar o acesso"}
      heroContent={{
        title: "Esqueceu sua senha?",
        description: "Não se preocupe, isso acontece. Vamos te ajudar a recuperar o acesso de forma rápida e segura",
        image: <Lock className="w-24 h-24 text-white" strokeWidth={1.5} />
      }}
    >
      {!emailSent ? (
        // Estado 1: Request form
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              autoComplete="email"
              className={errors.email ? "border-red-500 focus-visible:ring-red-500" : ""}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-sm text-red-500" role="alert">{errors.email.message}</p>
            )}
            <p className="text-sm text-ink-300 font-light">
              Digite o e-mail cadastrado na sua conta
            </p>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                Enviar link de recuperação
              </>
            )}
          </Button>

          <div className="text-center">
            <Link
              href="/auth/login"
              className="text-sm text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded"
            >
              Voltar para login
            </Link>
          </div>
        </form>
      ) : (
        // Estado 2: Email sent confirmation
        <div className="space-y-6">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-ink-900">
                Link enviado com sucesso!
              </h3>
              <p className="text-sm text-ink-300 font-light">
                Enviamos um e-mail para{" "}
                <span className="font-medium text-ink-400">{sentEmail}</span>{" "}
                com instruções para redefinir sua senha.
              </p>
              <p className="text-sm text-ink-300 font-light">
                Se não receber em alguns minutos, verifique sua pasta de spam.
              </p>
            </div>
          </div>

          <Button
            asChild
            size="lg"
            className="w-full"
          >
            <Link href="/auth/login">
              Voltar para login
            </Link>
          </Button>

          <div className="text-center">
            <button
              type="button"
              onClick={handleResend}
              disabled={isLoading}
              className="text-sm text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded disabled:opacity-50"
            >
              {isLoading ? "Reenviando..." : "Não recebeu? Reenviar e-mail"}
            </button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
