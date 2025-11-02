import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppShell from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogOut, Shield, UserRound } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/supabase/auth";
import { useToast } from "@/hooks/use-toast";

const ProfilePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await signOut();
      toast({
        title: "Logout realizado com sucesso",
      });
      navigate("/auth/login", { replace: true });
    } catch (error) {
      toast({
        title: "Erro ao fazer logout",
        description: error instanceof Error ? error.message : "Não foi possível sair. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const userInitial = user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U";
  const userName = user?.user_metadata?.full_name || "Usuário";
  const userEmail = user?.email || "";

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8">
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
          <h2 className="text-sm font-semibold text-ink-900">Preferências</h2>
          <p className="text-sm text-ink-500">Notificações push, integrações e equipe serão configurados nesta área em breve.</p>
        </div>
        <Separator />
        <div className="flex items-center justify-between text-sm text-ink-600">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-brand-400" aria-hidden="true" />
            <span>Plano atual</span>
          </div>
          <span>Essencial</span>
        </div>
        <Button className="w-full rounded-full" variant="outline">
          <UserRound className="mr-2 h-4 w-4" aria-hidden="true" />
          Gerenciar equipe
        </Button>
        <Button 
          className="w-full rounded-full" 
          variant="ghost"
          onClick={handleLogout}
          disabled={isLoading}
        >
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          {isLoading ? "Saindo..." : "Sair"}
        </Button>
      </Card>
      </main>
    </AppShell>
  );
};

export default ProfilePage;
