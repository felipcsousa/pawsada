import AppShell from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Inbox as InboxIcon, MessageCircle } from "lucide-react";

const InboxPage = () => (
  <AppShell>
    <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-ink-900">Inbox</h1>
          <p className="text-sm text-ink-500">Centralize mensagens de tutores, notificações e lembretes do sistema.</p>
        </div>
        <Badge className="border bg-brand-50 text-brand-600">Em breve</Badge>
      </div>
      <div className="mt-6 flex flex-1 flex-col items-center justify-center gap-4 rounded-[var(--radius-md)] border border-dashed border-ink-200 bg-surface-alt px-6 py-10 text-center text-sm text-ink-500">
        <InboxIcon className="h-12 w-12 text-brand-400" aria-hidden="true" />
        <p>Em breve você poderá responder WhatsApp, Instagram e e-mail sem sair do dashboard.</p>
        <Button className="rounded-full" variant="outline">
          <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
          Ver demonstração
        </Button>
      </div>
    </main>
  </AppShell>
);

export default InboxPage;
