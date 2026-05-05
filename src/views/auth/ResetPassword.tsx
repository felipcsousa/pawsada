import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Loader2, CheckCircle2 } from "lucide-react";

import { AuthLayout } from "@/components/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordStrength } from "@/components/ui/password-strength";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { navigateToApp } from "@/domains/platform";
import { AuthField } from "./components/AuthField";
import { AuthLoading } from "./components/AuthLoading";

const resetPasswordSchema = z
  .object({
    password: z.string().max(72, "Senha muito longa").min(8, "Senha deve ter no mínimo 8 caracteres"),
    confirmPassword: z.string().max(72, "Senha muito longa")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"]
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

function PasswordRequirement({ met, label }: { met: boolean; label: string }) {
  return (
    <div className={`flex items-center gap-2 text-xs ${met ? "text-success" : "text-ink-400"}`}>
      <CheckCircle2 className={`h-3 w-3 ${met ? "text-success" : "text-ink-300"}`} />
      <span>{label}</span>
    </div>
  );
}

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
    resolver: zodResolver(resetPasswordSchema),
    mode: "onChange"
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
      if (process.env.NODE_ENV !== "production") {
        console.error("Erro ao atualizar senha:", error);
      }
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
        <AuthLoading />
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
          <AuthField
            id="password"
            label="Nova senha"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.password?.message}
            register={register("password")}
          >
            <PasswordStrength password={password || ""} />
          </AuthField>

          {password && (
            <div className="space-y-1 pt-1 -mt-3">
              <PasswordRequirement met={password !== password.toLowerCase()} label="Maiúscula" />
              <PasswordRequirement met={password !== password.toUpperCase()} label="Minúscula" />
              <PasswordRequirement met={/\d/.test(password)} label="Número" />
              <PasswordRequirement met={password.length >= 8} label="Mínimo 8 caracteres" />
            </div>
          )}

          <AuthField
            id="confirmPassword"
            label="Confirmar nova senha"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            register={register("confirmPassword")}
          />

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
