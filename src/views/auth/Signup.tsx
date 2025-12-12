import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Heart, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordStrength } from "@/components/ui/password-strength";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { signUpWithEmail } from "@/lib/supabase/auth";
import { getSafeRedirectPath, navigateToApp } from "@/lib/appDomain";

const signupSchema = z.object({
  name: z.string().min(3, "Nome deve ter ao menos 3 caracteres").max(100),
  email: z.string().email("E-mail inválido").max(255),
  password: z.string().min(8, "Senha deve ter no mínimo 8 caracteres"),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine(val => val === true, "Você precisa aceitar os termos")
}).refine(data => data.password === data.confirmPassword, {
  message: "As senhas não coincidem",
  path: ["confirmPassword"]
});

type SignupFormData = z.infer<typeof signupSchema>;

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

  const { register, handleSubmit, formState: { errors }, watch, control } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      acceptTerms: false
    }
  });

  const password = watch("password");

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
        title: "Conta criada com sucesso! 🎉",
        description: requiresEmailConfirmation
          ? "Enviamos um e-mail de confirmação. Verifique sua caixa de entrada para concluir o cadastro."
          : "Bem-vindo ao Furry Haven HQ. Redirecionando para configuração..."
      });

      if (requiresEmailConfirmation) {
        navigateToApp("/auth/login", { navigate: router.push, replace: true });
      } else {
        navigateToApp(redirectPath, { navigate: router.push, replace: true });
      }
    } catch (error) {
      console.error("Erro ao criar conta no Supabase:", error);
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
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  return (
    <AuthLayout
      title="Criar conta grátis"
      subtitle="Comece a transformar a gestão do seu hotel pet hoje mesmo"
      heroContent={{
        title: "Bem-vindo ao Furry Haven HQ",
        description: "Gerencie seu hotel pet com simplicidade e encante seus clientes com uma experiência profissional",
        image: <Heart className="w-24 h-24 text-white" strokeWidth={1.5} />
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {/* Name field */}
        <div className="space-y-2">
          <Label htmlFor="name">Nome completo</Label>
          <Input
            id="name"
            type="text"
            placeholder="Seu nome"
            className={errors.name ? "border-red-500 focus-visible:ring-red-500" : ""}
            {...register("name")}
          />
          {errors.name && (
            <p className="text-sm text-red-500" role="alert">{errors.name.message}</p>
          )}
        </div>

        {/* Email field */}
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            placeholder="seu@email.com"
            className={errors.email ? "border-red-500 focus-visible:ring-red-500" : ""}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-sm text-red-500" role="alert">{errors.email.message}</p>
          )}
        </div>

        {/* Password field */}
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            className={errors.password ? "border-red-500 focus-visible:ring-red-500" : ""}
            {...register("password")}
          />
          <PasswordStrength password={password || ""} />
          {errors.password && (
            <p className="text-sm text-red-500" role="alert">{errors.password.message}</p>
          )}
        </div>

        {/* Confirm password field */}
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmar senha</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            className={errors.confirmPassword ? "border-red-500 focus-visible:ring-red-500" : ""}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-sm text-red-500" role="alert">{errors.confirmPassword.message}</p>
          )}
        </div>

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
              <p className="text-sm text-red-500" role="alert">{errors.acceptTerms.message}</p>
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
