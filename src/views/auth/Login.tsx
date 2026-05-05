
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Calendar } from "lucide-react";
import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { signInWithEmail } from "@/domains/platform/auth";
import { APP_HOME_PATH, getSafeRedirectPath, navigateToApp } from "@/domains/platform";
import { AuthField } from "./components/AuthField";
import { AuthLoading } from "./components/AuthLoading";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido").max(255, "E-mail muito longo"),
  password: z.string().min(1, "Senha obrigatória").max(72, "Senha muito longa"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user, loading } = useAuth();

  const redirectPath = useMemo(
    () => getSafeRedirectPath(searchParams.get("next"), APP_HOME_PATH),
    [searchParams]
  );

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    }
  });

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigateToApp(redirectPath, { replace: true, navigate: router.push });
    }
  }, [user, loading, router, redirectPath]);

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);

    try {
      const result = await signInWithEmail({ email: data.email, password: data.password });

      if (result.session) {
        toast({
          title: "Login realizado com sucesso!",
          description: "Redirecionando para o painel..."
        });
        navigateToApp(redirectPath, { replace: true, navigate: router.push });
      } else {
        throw new Error("Sessão não foi estabelecida. Tente novamente.");
      }
    } catch (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao realizar login com Supabase:", error);
      }
      toast({
        title: "Não foi possível entrar",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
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
      title="Bem-vindo de volta"
      subtitle="Acesse seu painel e continue cuidando dos seus pets"
      heroContent={{
        title: "Que bom te ver de volta!",
        description: "Acesse seu painel e continue oferecendo a melhor experiência para seus clientes",
        image: <Calendar className="w-24 h-24 text-white" strokeWidth={1.5} />
      }}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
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
          autoComplete="current-password"
          error={errors.password?.message}
          register={register("password")}
        >
          <Link
            href="/auth/forgot-password"
            className="text-sm text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded"
          >
            Esqueceu a senha?
          </Link>
        </AuthField>

        {/* Submit button */}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={isLoading}
        >
          {isLoading ? "Entrando..." : "Entrar"}
        </Button>

        {/* Sign up link */}
        <p className="text-center text-sm text-ink-300">
          Não tem conta?{" "}
          <Link
            href="/auth/signup"
            className="text-brand-400 hover:text-brand-600 underline-offset-4 hover:underline font-medium focus-visible:outline-2 focus-visible:outline-brand-400 focus-visible:outline-offset-2 rounded"
          >
            Cadastre-se
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
