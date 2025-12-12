import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogOut, Shield } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLogout } from "@/hooks/useLogout";

const ProfilePage = () => {
  const { user } = useAuth();
  const { handleLogout, isLoggingOut } = useLogout();

  const userInitial = user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U";
  const userName = user?.user_metadata?.full_name || "Usuário";
  const userEmail = user?.email || "";
  const planLabel = "Gratuito";

  return (
    <div className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-600">
          {userInitial}
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">{userName}</h1>
          <p className="text-sm text-ink-500">{userEmail}</p>
        </div>
      </div>

      <Card className="mt-6 space-y-4 rounded-[var(--radius-md)] border border-ink-200 bg-surface px-5 py-5 shadow-[var(--shadow-soft-sm)]">
        <div>
          <h2 className="text-sm font-semibold text-ink-900">Conta e preferências</h2>
          <p className="text-sm text-ink-500">Ajuste dados da conta, notificações e preferências gerais na página de Configurações.</p>
        </div>
        <Separator />
        <div className="flex items-start justify-between gap-4 text-sm text-ink-600">
          <div className="flex items-start gap-2">
            <Shield className="mt-0.5 h-4 w-4 text-brand-400" aria-hidden="true" />
            <div>
              <span className="text-ink-900 font-semibold block">Plano atual</span>
              <span className="text-xs text-ink-500">Todos os hotéis estão no plano gratuito enquanto finalizamos o billing.</span>
            </div>
          </div>
          <span className="text-ink-900 font-semibold">{planLabel}</span>
        </div>
        <Button className="w-full rounded-full" variant="outline" asChild>
          <Link href="/settings">Ir para Configurações</Link>
        </Button>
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
    </div>
  );
};

export default ProfilePage;
