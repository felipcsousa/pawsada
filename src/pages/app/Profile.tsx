import MobileAppShell from "@/components/layouts/MobileAppShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LogOut, Shield, UserRound } from "lucide-react";

const ProfilePage = () => (
  <MobileAppShell>
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-semibold text-brand-600">
          A
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">Ana Souza</h1>
          <p className="text-sm text-ink-500">Proprietária • Hotel Pet Encantos</p>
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
        <Button className="w-full rounded-full" variant="ghost">
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Sair
        </Button>
      </Card>
    </main>
  </MobileAppShell>
);

export default ProfilePage;
