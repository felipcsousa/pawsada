'use client';

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useLogout } from "@/hooks/useLogout";
import { LogOut, Shield } from "lucide-react";

const AccountSettings = () => {
  const { user } = useAuth();
  const { handleLogout, isLoggingOut } = useLogout();

  const userInitial =
    user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U";
  const userName = user?.user_metadata?.full_name || "Usuário";
  const userEmail = user?.email || "";
  const planLabel = "Gratuito";

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold text-ink-900">Conta</h1>
        <p className="text-sm text-ink-500">
          Gerencie seus dados, preferências e acesso à plataforma.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[320px_1fr] items-start">
        <Card className="space-y-4 border-ink-100 p-5">
          <h2 className="text-sm font-semibold text-ink-900">Perfil</h2>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-600">
              {userInitial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink-900 truncate">{userName}</p>
              <p className="text-xs text-ink-500 truncate">{userEmail}</p>
            </div>
          </div>
        </Card>

        <Card className="space-y-6 border-ink-100 p-6">
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Conta e preferências</h2>
            <p className="text-sm text-ink-500">
              Confira dados de acesso e detalhes importantes da sua conta.
            </p>
          </div>
          <Separator />
          <div className="flex items-start justify-between gap-4 text-sm text-ink-600">
            <div className="flex items-start gap-2">
              <Shield className="mt-0.5 h-4 w-4 text-brand-400" aria-hidden="true" />
              <div>
                <span className="text-ink-900 font-semibold block">Plano ativo</span>
                <span className="text-xs text-ink-500">
                  Todos os hotéis estão no plano gratuito enquanto finalizamos o billing.
                </span>
              </div>
            </div>
            <span className="text-ink-900 font-semibold">{planLabel}</span>
          </div>
          <Button
            className="w-full rounded-full"
            variant="ghost"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
            {isLoggingOut ? "Saindo..." : "Sair"}
          </Button>
        </Card>
      </section>
    </div>
  );
};

export default AccountSettings;
