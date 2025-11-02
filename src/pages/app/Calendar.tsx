import AppShell from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/button";
import { CalendarDays, Sparkles } from "lucide-react";

const CalendarPage = () => (
  <AppShell>
    <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-ink-900">Calendário</h1>
        <p className="text-sm text-ink-500">Em breve: visão semanal para organizar hospedagens, banhos e daycare.</p>
      </div>
      <div className="mt-6 flex flex-col items-center gap-4 rounded-[var(--radius-md)] border border-dashed border-ink-200 bg-surface-alt px-6 py-10 text-center text-sm text-ink-500">
        <CalendarDays className="h-10 w-10 text-brand-400" aria-hidden="true" />
        <p>Estamos trabalhando no calendário inteligente com arrastar & soltar e sincronização com Google Agenda.</p>
        <Button className="rounded-full">
          <Sparkles className="mr-2 h-4 w-4" aria-hidden="true" />
          Avisar quando ficar pronto
        </Button>
      </div>
    </main>
  </AppShell>
);

export default CalendarPage;
