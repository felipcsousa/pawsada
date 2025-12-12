import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Loader2 } from "lucide-react";

import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordStrength } from "@/components/ui/password-strength";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { navigateToApp } from "@/lib/appDomain";

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Senha deve ter no mínimo 8 caracteres"),
    confirmPassword: z.string()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"]
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

const ResetPassword = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasActiveRecoverySession, setHasActiveRecoverySession] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema)
  });

  const password = watch("password");

  useEffect(() => {
    let isMounted = true;

    const syncSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!isMounted) return;
      setHasActiveRecoverySession(Boolean(data.session));
      setSessionChecked(true);
    };

    syncSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setHasActiveRecoverySession(Boolean(session));
      setSessionChecked(true);
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (formData: ResetPasswordFormData) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: formData.password });

      if (error) {
        throw error;
      }

      toast({
        title: "Senha atualizada com sucesso!",
        description: "Você já pode entrar com sua nova senha."
      });

      navigateToApp("/auth/login", { navigate: router.push, replace: true });
    } catch (error) {
      console.error("Erro ao atualizar senha:", error);
      toast({
        title: "Não foi possível atualizar a senha",
        description: error instanceof Error ? error.message : "Tente novamente em alguns instantes.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Definir nova senha"
      subtitle="Crie uma nova senha forte para proteger sua conta"
      heroContent={{
        title: "Recupere o acesso em poucos passos",
        description: "Uma senha segura mantém seus dados protegidos e seus clientes tranquilos.",
        image: <KeyRound className="w-24 h-24 text-white" strokeWidth={1.5} />
      }}
    >
      {!sessionChecked ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
        </div>
      ) : !hasActiveRecoverySession ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-ink-900">Link inválido ou expirado</h2>
            <p className="text-sm text-ink-300">
              Solicite um novo link de redefinição e abra-o a partir do mesmo dispositivo para continuar o processo.
            </p>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link href="/auth/forgot-password">Solicitar novo link</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="password">Nova senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              className={errors.password ? "border-red-500 focus-visible:ring-red-500" : ""}
              {...register("password")}
            />
            <PasswordStrength password={password || ""} />
            {errors.password && (
              <p className="text-sm text-red-500" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmar nova senha</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              className={errors.confirmPassword ? "border-red-500 focus-visible:ring-red-500" : ""}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-sm text-red-500" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando nova senha...
              </>
            ) : (
              "Salvar nova senha"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
