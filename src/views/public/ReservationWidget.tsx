"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { parseISO, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";
import { calculateStayQuote } from "@/lib/capacity/capacityEngine";
import { submitReservationRequest } from "../../../app/hotel/[slug]/actions";
import { Loader2, CalendarIcon, Users } from "lucide-react";
import {
  addDaysISO,
  deriveSpeciesOptions,
  determineAllocation,
  getAllocationValidationMessage,
  nextDay,
  type WingAvailabilityPayload,
} from "@/lib/reservations/newReservationHelpers";

export type { WingAvailabilityPayload };

type ReservationWidgetProps = {
  slug: string;
  wings: WingAvailabilityPayload[];
  availabilityStart: string;
  availabilityEnd: string;
  accentColor?: string;
};

const whatsappMask = (value: string) => value.replace(/\D/g, "");

export default function ReservationWidget({ slug, wings, availabilityStart, availabilityEnd, accentColor }: ReservationWidgetProps) {
  const { toast } = useToast();
  // ... (keep existing hooks)

  // ...


  const [species, setSpecies] = useState<Database["public"]["Enums"]["pet_species"]>("dog");
  const [petCount, setPetCount] = useState(1);
  const [checkIn, setCheckIn] = useState(availabilityStart);
  const [checkOut, setCheckOut] = useState(nextDay(availabilityStart, availabilityEnd));
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const speciesOptions = useMemo(() => deriveSpeciesOptions(wings), [wings]);

  useEffect(() => {
    if (speciesOptions.length && !speciesOptions.includes(species)) {
      setSpecies(speciesOptions[0]);
    }
  }, [speciesOptions, species]);

  const allocation = useMemo(
    () =>
      determineAllocation({
        wings,
        species,
        petCount,
        checkIn,
        checkOut,
      }),
    [wings, species, petCount, checkIn, checkOut],
  );

  const quote = useMemo(() => {
    if (allocation.status !== "success") return null;
    const assignmentQuotes = allocation.assignments
      .map((assignment) => {
        const baseQuote = calculateStayQuote({
          wing: assignment.wing,
          petCount: assignment.petCount,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          pricingTiers: assignment.wing.pricing_tiers,
          specialRates: assignment.wing.special_rates,
        });
        if (!baseQuote) return null;
        return {
          totalAmount: baseQuote.totalAmount,
          totalNights: baseQuote.totalNights,
        };
      })
      .filter(Boolean) as Array<{ totalAmount: number; totalNights: number }>;

    if (!assignmentQuotes.length) return null;

    const totalAmount = assignmentQuotes.reduce((sum, item) => sum + item.totalAmount, 0);
    const totalNights = assignmentQuotes[0].totalNights;

    return {
      totalAmount,
      totalNights,
      allocationCount: allocation.assignments.length,
    };
  }, [allocation, checkIn, checkOut]);

  const validationMessage = useMemo(() => getAllocationValidationMessage(allocation), [allocation]);

  const handlePreSubmit = () => {
    if (allocation.status !== "success") {
      toast({ title: "Sem disponibilidade", description: validationMessage ?? "Ajuste as datas ou número de pets." });
      return;
    }
    if (checkOut <= checkIn) {
      toast({ title: "Datas inválidas", description: "Selecione uma data de saída após o check-in." });
      return;
    }
    setIsDialogOpen(true);
  };

  if (!wings.length) {
    return <p className="text-sm text-ink-500">O hotel ainda está configurando a disponibilidade.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium text-ink-600">
          <span className="text-2xl font-bold text-ink-900">
            {quote ? formatCurrency(quote.totalAmount) : "R$ --"}
          </span>{" "}
          <span className="text-ink-500 font-normal">/ total estimado</span>
        </div>
      </div>

      <div className="rounded-xl border border-ink-200 overflow-hidden shadow-sm">
        <div className="flex border-b border-ink-200">
          <div className="flex-1 border-r border-ink-200 px-3 py-2 relative hover:bg-ink-50 transition-colors">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink-800">Check-in</label>
            <input
              type="date"
              value={checkIn}
              min={availabilityStart}
              max={availabilityEnd}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full bg-transparent p-0 text-sm focus:outline-none text-ink-600 font-medium"
            />
          </div>
          <div className="flex-1 px-3 py-2 relative hover:bg-ink-50 transition-colors">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink-800">Check-out</label>
            <input
              type="date"
              value={checkOut}
              min={addDaysISO(checkIn, 1)}
              max={availabilityEnd}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full bg-transparent p-0 text-sm focus:outline-none text-ink-600 font-medium"
            />
          </div>
        </div>
        <div className="px-3 py-2 hover:bg-ink-50 transition-colors flex items-center justify-between">
          <div className="flex-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink-800">Hóspedes</label>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-sm text-ink-600 font-medium">{petCount} pet(s)</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {speciesOptions.map((s) => (
              <button
                key={s}
                onClick={() => setSpecies(s)}
                className={`p-1.5 rounded-md transition-colors ${species === s ? "bg-brand-100/50 text-brand-700 ring-1 ring-brand-200" : "text-ink-400 hover:text-ink-600 hover:bg-ink-100"}`}
                title={s === "dog" ? "Cães" : "Gatos"}
              >
                <span className="sr-only">{s === "dog" ? "Cães" : "Gatos"}</span>
                {s === "dog" ? "🐶" : "🐱"}
              </button>
            ))}
            <div className="h-4 w-px bg-ink-200 mx-1" />
            <button
              className="h-6 w-6 flex items-center justify-center rounded-full border border-ink-200 hover:border-ink-400 disabled:opacity-50 text-ink-500"
              onClick={() => setPetCount(Math.max(1, petCount - 1))}
              disabled={petCount <= 1}
            >
              -
            </button>
            <button
              className="h-6 w-6 flex items-center justify-center rounded-full border border-ink-200 hover:border-ink-400 text-ink-500"
              onClick={() => setPetCount(petCount + 1)}
            >
              +
            </button>
          </div>
        </div>
      </div>

      <Button
        size="lg"
        className="w-full rounded-xl text-white font-semibold shadow-md transition-all active:scale-[0.98] hover:opacity-90"
        style={accentColor ? { backgroundColor: accentColor } : undefined}
        onClick={handlePreSubmit}
        disabled={allocation.status !== "success"}
      >
        Solicitar Reserva
      </Button>

      {validationMessage ? (
        <p className="text-center text-xs text-destructive font-medium bg-destructive/5 py-2 rounded-lg">{validationMessage}</p>
      ) : quote ? (
        <div className="space-y-3 pt-2">
          <div className="flex justify-between text-sm text-ink-600">
            <span className="underline decoration-ink-300">R$ {((quote.totalAmount / quote.totalNights)).toFixed(2)} x {quote.totalNights} noites</span>
            <span>{formatCurrency(quote.totalAmount)}</span>
          </div>
          {quote.allocationCount > 1 && (
            <div className="flex justify-between text-sm text-ink-600">
              <span>Taxa de ocupação múltipla</span>
              <span className="text-ink-400 text-xs">(incluso)</span>
            </div>
          )}
          <div className="border-t border-ink-100 pt-3 flex justify-between font-bold text-ink-900">
            <span>Total</span>
            <span>{formatCurrency(quote.totalAmount)}</span>
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-center gap-2 pt-2 opacity-60">
        <ShieldCheckIcon className="h-3 w-3" />
        <span className="text-[10px] font-medium uppercase tracking-wide">Garantia Pawsada</span>
      </div>

      <ReservationDetailsDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        summary={{
          checkIn,
          checkOut,
          petCount,
          species,
          totalAmount: quote?.totalAmount ?? 0,
          nights: quote?.totalNights ?? 0
        }}
        onSubmit={async (details) => {
          if (allocation.status !== 'success') return;
          const assignments = allocation.assignments;
          const multi = assignments.length > 1;

          try {
            await submitReservationRequest({
              slug,
              checkInDate: checkIn,
              checkOutDate: checkOut,
              petCount,
              tutorName: details.name,
              tutorWhatsapp: whatsappMask(details.whatsapp),
              tutorEmail: details.email,
              notes: details.notes,
              assignments: assignments.map((assignment, index) => {
                const autoNote = multi
                  ? `[Pawsada] Parte ${index + 1}/${assignments.length} de um pedido total com ${petCount} pet(s).`
                  : undefined;

                return {
                  wingId: assignment.wing.id,
                  petCount: assignment.petCount,
                  petDetails: [{ species, count: assignment.petCount }],
                  notes: autoNote,
                };
              }),
            });

            toast({
              title: "Pedido enviado!",
              description: "O hotel recebeu sua solicitação e entrará em contato pelo WhatsApp.",
            });
            setIsDialogOpen(false);
          } catch (error) {
            const description =
              error instanceof Error ? error.message : "Tente novamente mais tarde.";
            toast({
              title: "Erro ao reservar",
              description,
              variant: "destructive",
            });
          }
        }}
      />
    </div>
  );
}

function ShieldCheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}


function ReservationDetailsDialog({
  open,
  onOpenChange,
  summary,
  onSubmit
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: { checkIn: string; checkOut: string; petCount: number; species: string; totalAmount: number; nights: number };
  onSubmit: (data: { name: string; whatsapp: string; email: string; notes: string }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!name.trim() || !whatsapp.trim()) return;
    startTransition(async () => {
      await onSubmit({ name, whatsapp, email, notes });
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md gap-0 p-0 overflow-hidden rounded-2xl">
        <div className="bg-brand-50/50 p-6 border-b border-ink-100">
          <DialogHeader>
            <DialogTitle>Confirmar solicitação</DialogTitle>
            <DialogDescription>
              Envie seus dados para o hotel aprovar a reserva.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex items-center justify-between rounded-lg bg-white p-3 shadow-sm border border-ink-100">
            <div className="flex flex-col">
              <span className="text-xs text-ink-500 font-medium uppercase tracking-wide">Check-in</span>
              <span className="font-semibold text-ink-900">{format(parseISO(summary.checkIn), "dd/MM", { locale: ptBR })}</span>
            </div>
            <div className="h-8 w-px bg-ink-100" />
            <div className="flex flex-col text-center">
              <span className="text-xs text-ink-500 font-medium uppercase tracking-wide">Check-out</span>
              <span className="font-semibold text-ink-900">{format(parseISO(summary.checkOut), "dd/MM", { locale: ptBR })}</span>
            </div>
            <div className="h-8 w-px bg-ink-100" />
            <div className="flex flex-col text-end">
              <span className="text-xs text-ink-500 font-medium uppercase tracking-wide">Total</span>
              <span className="font-semibold text-brand-700">{formatCurrency(summary.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4 bg-white">
          <div className="space-y-2">
            <Label htmlFor="name">Nome completo</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Como você gostaria de ser chamado?" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input id="whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(00) 00000-0000" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail <span className="text-ink-400 font-normal">(opcional)</span></Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Para receber o comprovante" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Observações <span className="text-ink-400 font-normal">(opcional)</span></Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Restrições alimentares, medicamentos, etc." className="resize-none" rows={3} />
          </div>
        </div>

        <DialogFooter className="p-6 pt-2 bg-white">
          <Button onClick={handleSubmit} disabled={isSubmitting || !name || !whatsapp} className="w-full rounded-xl" size="lg">
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Enviar solicitação
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
