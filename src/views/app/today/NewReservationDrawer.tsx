"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { HotelRecord } from "@/lib/supabase/hotels";
import { calculateStayQuote } from "@/lib/capacity/capacityEngine";
import {
  addDaysISO,
  type WingAvailabilityPayload,
} from "@/lib/reservations/newReservationHelpers";
import { Loader2, PawPrint, Users, CalendarDays, AlertCircle } from "lucide-react";
import { createInternalReservation } from "../../../../app/(app)/(protected)/today/actions";
import type { Database } from "@/integrations/supabase/types";
import { useReservationSelection } from "@/hooks/useReservationSelection";

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hotel: HotelRecord | null | undefined;
  wings: WingAvailabilityPayload[];
  availabilityStart: string;
  availabilityEnd: string;
  onCreated: () => void;
};

const whatsappMask = (value: string) => value.replace(/\D/g, "");

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function NewReservationDrawer({
  open,
  onOpenChange,
  hotel,
  wings,
  availabilityStart,
  availabilityEnd,
  onCreated,
}: DrawerProps) {
  const { toast } = useToast();
  const {
    species,
    setSpecies,
    petCount,
    setPetCount,
    checkIn,
    setCheckIn,
    checkOut,
    setCheckOut,
    speciesOptions,
    allocation,
    quote,
    validationMessage,
  } = useReservationSelection({
    wings,
    availabilityStart,
    availabilityEnd,
  });

  const [tutorName, setTutorName] = useState("");
  const [tutorWhatsapp, setTutorWhatsapp] = useState("");
  const [tutorEmail, setTutorEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [petForms, setPetForms] = useState<string[]>(() => Array.from({ length: petCount }, () => ""));
  const [isSubmitting, startTransition] = useTransition();

  // Reset internal fields on open
  useEffect(() => {
    if (open) {
      setTutorName("");
      setTutorWhatsapp("");
      setTutorEmail("");
      setNotes("");
      setPetForms([""]);
    }
  }, [open]);

  useEffect(() => {
    setPetForms((current) => {
      if (current.length === petCount) return current;
      const next = [...current];
      if (petCount > current.length) {
        for (let i = current.length; i < petCount; i += 1) {
          next.push("");
        }
      } else {
        next.length = petCount;
      }
      return next;
    });
  }, [petCount]);

  const hotelPublished = Boolean(hotel?.is_published);
  const petsValid = petForms.every((pet) => pet.trim().length > 0);

  const canSubmit =
    Boolean(hotel?.id) &&
    hotelPublished &&
    allocation.status === "success" &&
    tutorName.trim().length > 2 &&
    whatsappMask(tutorWhatsapp).length >= 10 &&
    petsValid;

  const handleSubmit = () => {
    if (!hotel?.id) {
      toast({ title: "Hotel não encontrado", description: "Finalize o cadastro do hotel antes de criar reservas.", variant: "destructive" });
      return;
    }
    if (allocation.status !== "success") {
      toast({ title: "Sem disponibilidade", description: validationMessage ?? "Ajuste as datas ou o número de pets.", variant: "destructive" });
      return;
    }
    if (!petsValid) {
      toast({ title: "Informe os pets", description: "Digite o nome de todos os pets desta reserva.", variant: "destructive" });
      return;
    }
    startTransition(async () => {
      try {
        const multi = allocation.assignments.length > 1;
        const petQueue = petForms.map((pet) => ({
          name: pet.trim(),
          species,
        }));
        let petOffset = 0;
        await createInternalReservation({
          hotelId: hotel.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          petCount,
          tutorName: tutorName.trim(),
          tutorWhatsapp: whatsappMask(tutorWhatsapp),
          tutorEmail: tutorEmail.trim(),
          notes: notes.trim(),
          assignments: allocation.assignments.map((assignment, index) => {
            const autoNote = multi ? `[Pawsada] Parte ${index + 1}/${allocation.assignments.length} de um pedido total com ${petCount} pet(s).` : undefined;
            const assignmentPets = petQueue.slice(petOffset, petOffset + assignment.petCount);
            petOffset += assignment.petCount;
            if (assignmentPets.length !== assignment.petCount) {
              throw new Error("Os dados dos pets estão inconsistentes.");
            }
            return {
              wingId: assignment.wing.id,
              petCount: assignment.petCount,
              petDetails: assignmentPets.map((pet) => ({
                name: pet.name,
                species: pet.species,
              })),
              notes: autoNote,
            };
          }),
        });
        toast({
          title: "Reserva criada",
          description: "O pedido entrou na sua pipeline e aguarda confirmação.",
        });
        onOpenChange(false);
        onCreated();
      } catch (error) {
        toast({
          title: "Erro ao criar reserva",
          description: error instanceof Error ? error.message : "Tente novamente em instantes.",
          variant: "destructive",
        });
      }
    });
  };

  const disabledReason = !hotelPublished
    ? "Publique o hotel para criar reservas internas."
    : !wings.length
      ? "Cadastre pelo menos uma ala ativa antes de criar reservas internas."
      : !speciesOptions.length
        ? "Atualize as alas para aceitar pelo menos uma espécie."
        : null;

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto w-full max-w-4xl rounded-t-3xl border border-ink-200 p-0">
        <DrawerHeader className="space-y-2 border-b border-ink-100 px-6 py-4 text-left">
          <DrawerTitle>Nova reserva</DrawerTitle>
          <DrawerDescription>Cadastre pedidos internos quando o tutor entra em contato fora do site.</DrawerDescription>
        </DrawerHeader>

        <div className="grid gap-6 px-6 py-6 md:grid-cols-2">
          <section className="space-y-4">
            <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink-700">
                <CalendarDays className="h-4 w-4" />
                Período
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="today-checkin">Check-in</Label>
                  <Input
                    id="today-checkin"
                    type="date"
                    value={checkIn}
                    min={availabilityStart}
                    max={availabilityEnd}
                    onChange={(event) => setCheckIn(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="today-checkout">Check-out</Label>
                  <Input
                    id="today-checkout"
                    type="date"
                    value={checkOut}
                    min={addDaysISO(checkIn, 1)}
                    max={availabilityEnd}
                    onChange={(event) => setCheckOut(event.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink-700">
                <Users className="h-4 w-4" />
                Hóspedes
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {speciesOptions.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSpecies(value)}
                    className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition ${species === value ? "border-brand-300 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-500 hover:border-ink-300"
                      }`}
                  >
                    <PawPrint className="h-4 w-4" />
                    {value === "dog" ? "Cães" : "Gatos"}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="text-sm text-ink-500">Quantidade</span>
                <div className="inline-flex items-center rounded-full border border-ink-200">
                  <button
                    type="button"
                    className="h-8 w-8 text-lg text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => setPetCount((current) => Math.max(1, current - 1))}
                    disabled={petCount <= 1}
                  >
                    -
                  </button>
                  <span className="w-12 text-center text-base font-semibold text-ink-900">{petCount}</span>
                  <button
                    type="button"
                    className="h-8 w-8 text-lg text-ink-500 transition hover:text-ink-900"
                    onClick={() => setPetCount((current) => current + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
              <div className="text-sm font-semibold text-ink-700">Pets nesta reserva</div>
              <p className="mt-2 text-xs text-ink-500">Preencha os nomes para facilitar o atendimento.</p>
              <div className="mt-4 space-y-2">
                {petForms.map((value, index) => (
                  <Input
                    key={`pet-${index}`}
                    value={value}
                    onChange={(event) =>
                      setPetForms((current) => {
                        const next = [...current];
                        next[index] = event.target.value;
                        return next;
                      })
                    }
                    placeholder={`Nome do pet ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-ink-600">Estimativa</div>
                {quote ? (
                  <Badge variant="outline" className="border-brand-200 text-brand-700">
                    {quote.allocationCount > 1 ? "Múltiplas alas" : "Uma ala"}
                  </Badge>
                ) : null}
              </div>
              <div className="mt-4 space-y-2">
                <p className="text-3xl font-bold text-ink-900">
                  {quote ? formatCurrency(quote.totalAmount) : "—"}
                </p>
                <p className="text-xs uppercase tracking-wide text-ink-400">
                  {quote ? `${quote.totalNights} noites` : "Selecione datas válidas"}
                </p>
              </div>
              {validationMessage ? (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4" />
                  {validationMessage}
                </div>
              ) : allocation.status === "success" ? (
                <ul className="mt-4 space-y-2 text-sm text-ink-600">
                  {allocation.assignments.map((assignment) => (
                    <li key={assignment.wing.id} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-xs font-medium text-ink-700">
                      <span>{assignment.wing.name}</span>
                      <span>{assignment.petCount} pet(s)</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="today-tutor-name">Nome do tutor</Label>
                  <Input
                    id="today-tutor-name"
                    value={tutorName}
                    onChange={(event) => setTutorName(event.target.value)}
                    placeholder="Ex.: Marina Costa"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="today-tutor-whatsapp">WhatsApp</Label>
                  <Input
                    id="today-tutor-whatsapp"
                    value={tutorWhatsapp}
                    onChange={(event) => setTutorWhatsapp(event.target.value)}
                    placeholder="(00) 00000-0000"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="today-tutor-email">
                    E-mail <span className="text-xs text-ink-400">(opcional)</span>
                  </Label>
                  <Input
                    id="today-tutor-email"
                    type="email"
                    value={tutorEmail}
                    onChange={(event) => setTutorEmail(event.target.value)}
                    placeholder="Para enviar confirmação"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="today-notes">
                    Observações <span className="text-xs text-ink-400">(opcional)</span>
                  </Label>
                  <Textarea
                    id="today-notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={3}
                    placeholder="Medicamentos, comedor separado, restrições..."
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <DrawerFooter className="border-t border-ink-100 bg-ink-50/50 px-6 py-4">
          <div className="flex flex-col gap-2 text-sm text-ink-500 lg:flex-row lg:items-center lg:justify-between">
            {disabledReason ? <span className="text-destructive">{disabledReason}</span> : null}
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                onClick={handleSubmit}
                disabled={!canSubmit || isSubmitting || Boolean(disabledReason)}
                className="h-12 rounded-2xl px-6 text-base font-semibold"
              >
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Criar reserva
              </Button>
            </div>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
