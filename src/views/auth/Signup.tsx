import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Heart, Loader2, CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { signUpWithEmail } from "@/domains/platform/auth";
import { getSafeRedirectPath, navigateToApp } from "@/domains/platform";
import { AuthField } from "./components/AuthField";
import { AuthLoading } from "./components/AuthLoading";
import { PasswordStrengthIndicator } from "./components/PasswordStrengthIndicator";

const signupSchema = z.object({
  name: z.string().min(3, "Nome deve ter ao menos 3 caracteres").max(100),
  email: z.string().email("E-mail inválido").max(255),
  password: z.string()
    .max(72, "Senha muito longa")
    .min(8, "Senha deve ter no mínimo 8 caracteres")
    .regex(/[a-z]/, "Deve conter ao menos uma letra minúscula")
    .regex(/[A-Z]/, "Deve conter ao menos uma letra maiúscula")
    .regex(/[0-9]/, "Deve conter ao menos um número"),
  confirmPassword: z.string().max(72, "Senha muito longa"),
  acceptTerms: z.boolean().refine(val => val === true, "Você precisa aceitar os termos")
}).refine(data => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"]
});

type SignupFormData = z.infer<typeof signupSchema>;

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-2 text-xs ${met ? "text-success" : "text-ink-400"}`}>
      <CheckCircle2 className={`h-3 w-3 ${met ? "text-success" : "text-ink-300"}`} />
      <span>{label}</span>
    </div>
  );
}

export default function Signup() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user, loading } = useAuth();

  const redirectPath = useMemo(
    () => getSafeRedirectPath(searchParams.get("next"), "/onboarding"),
    [searchParams]
  );

  const { register, handleSubmit, formState: { errors }, control, watch } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    defaultValues: {
      acceptTerms: false
    }
  });

  const watchPassword = watch("password");

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigateToApp(redirectPath, { replace: true, navigate: router.push });
    }
  }, [user, loading, router, redirectPath]);

  const onSubmit = async (data: SignupFormData) => {
    setIsLoading(true);

    try {
      const { session, user } = await signUpWithEmail({
        name: data.name,
        email: data.email,
        password: data.password
      });

      const requiresEmailConfirmation = !session && !user?.email_confirmed_at;

      toast({
        title: "Conta criada com sucesso!",
        description: requiresEmailConfirmation
          ? "Enviamos um e-mail de confirmação. Verifique sua caixa de entrada para concluir o cadastro."
          : "Bem-vindo ao Pawsada. Redirecionando para configuração..."
      });

      if (requiresEmailConfirmation) {
        navigateToApp("/auth/login", { navigate: router.push, replace: true });
      } else {
        navigateToApp(redirectPath, { navigate: router.push, replace: true });
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao criar conta no Supabase:", error);
      }
      toast({
        title: "Não foi possível criar a conta",
        description: error instanceof Error ? error.message : "Tente novamente em alguns instantes.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return <AuthLoading />;
  }

  return (
    <AuthLayout
      title="Criar conta grátis"
      subtitle="Comece a transformar a gestão do seu hotel pet hoje mesmo"
      heroContent={{
        title: "Bem-vindo ao Pawsada",
        description: "Gerencie seu hotel pet com simplicidade e encante seus clientes com uma experiência profissional",
        image: <Heart className="w-24 h-24 text-white" strokeWidth={1.5} />
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4">
          <p className="text-sm font-semibold text-brand-700">Benefícios de lançamento incluídos</p>
          <p className="mt-1 text-sm text-ink-700">
            Crie sua conta para ativar automaticamente as condições especiais de lançamento durante o onboarding.
          </p>
        </div>

        <AuthField
          id="name"
          label="Nome completo"
          placeholder="Seu nome"
          autoComplete="name"
          error={errors.name?.message}
          register={register("name")}
        />

        <AuthField
          id="email"
          label="E-mail"
          type="email"
          placeholder="seu@email.com"
          autoComplete="email"
          error={errors.email?.message}
          register={register("email")}
        />

        <AuthField
          id="password"
          label="Senha"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.password?.message}
          register={register("password")}
        >
          <PasswordStrengthIndicator control={control} />
        </AuthField>

        {watchPassword && (
          <div className="space-y-1 pt-1 -mt-3">
            <PasswordRequirement met={watchPassword !== watchPassword.toLowerCase()} label="Maiúscula" />
            <PasswordRequirement met={watchPassword !== watchPassword.toUpperCase()} label="Minúscula" />
            <PasswordRequirement met={/\d/.test(watchPassword)} label="Número" />
            <PasswordRequirement met={watchPassword.length >= 8} label="Mínimo 8 caracteres" />
          </div>
        )}

        <AuthField
          id="confirmPassword"
          label="Confirmar senha"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          register={register("confirmPassword")}
        />

        {/* Terms checkbox */}
        <div className="flex items-start gap-3">
          <Controller
            name="acceptTerms"
            control={control}
            defaultValue={false}
            render={({ field }) => (
              <Checkbox
                id="acceptTerms"
                checked={field.value}
                onCheckedChange={field.onChange}
                className={errors.acceptTerms ? "border-red-500" : ""}
                aria-invalid={!!errors.acceptTerms}
                aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
              />
            )}
          />
          <div className="space-y-1 leading-none">
            <Label
              htmlFor="acceptTerms"
              className="text-sm font-normal text-ink-300 cursor-pointer"
            >
              Li e aceito os{" "}
              <Link href="/terms" className="text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline">
                Termos de Uso
              </Link>{" "}
              e{" "}
              <Link href="/privacy" className="text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline">
                Política de Privacidade
              </Link>
            </Label>
            {errors.acceptTerms && (
              <p id="acceptTerms-error" className="text-sm text-red-500" role="alert">{errors.acceptTerms.message}</p>
            )}
          </div>
        </div>

        {/* Submit button */}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Criando conta...
            </>
          ) : (
            "Criar conta grátis"
          )}
        </Button>

        {/* Sign in link */}
        <p className="text-center text-sm text-ink-300">
          Já tem conta?{" "}
          <Link
            href="/auth/login"
            className="text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline font-medium focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded"
          >
            Faça login
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
