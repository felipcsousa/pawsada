"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { HotelRecord } from "@/domains/hotels";
import { calculateStayQuote } from "@/domains/reservations";
import {
  addDaysISO,
  type WingAvailabilityPayload,
} from "@/domains/reservations";
import { wingPricingFingerprint } from "@/domains/reservations";
import { Loader2, PawPrint, Users, CalendarDays, AlertCircle } from "lucide-react";
import { createInternalReservation } from "./serverActions";
import type { Database } from "@/integrations/supabase/types";
import { useReservationSelection } from "@/hooks/useReservationSelection";
import { TutorCombobox } from "@/components/tutors/TutorCombobox";
import type { TutorRecord } from "@/domains/clients";

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hotel: HotelRecord | null | undefined;
  wings: WingAvailabilityPayload[];
  availabilityStart: string;
  availabilityEnd: string;
  onCreated: () => void;
  isLoading?: boolean;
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
  isLoading,
}: DrawerProps) {
  const { toast } = useToast();

  // Determine if explicit wing selection is needed (simplified mode or different pricing)
  const hasSimplifiedWings = wings.some((w) => !w.capacity_control);
  const hasMultiplePricingConfigs = useMemo(() => {
    if (wings.length <= 1) return false;
    const fingerprints = wings.map(wingPricingFingerprint);
    return new Set(fingerprints).size > 1;
  }, [wings]);
  const requireExplicitSelection = hasSimplifiedWings || hasMultiplePricingConfigs;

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
    selectedWingId,
    setSelectedWingId,
    wingsForSpecies,
  } = useReservationSelection({
    wings,
    availabilityStart,
    availabilityEnd,
    requireExplicitSelection,
  });

  const [selectedTutor, setSelectedTutor] = useState<TutorRecord | null>(null);
  const [tutorMode, setTutorMode] = useState<"search" | "create">("search");
  const [newTutorData, setNewTutorData] = useState({ name: "", whatsapp: "", email: "" });
  const [notes, setNotes] = useState("");
  const [petForms, setPetForms] = useState<string[]>(() => Array.from({ length: petCount }, () => ""));
  const [isSubmitting, startTransition] = useTransition();
  const [tutorError, setTutorError] = useState<string | null>(null);

  // Reset internal fields on open
  useEffect(() => {
    if (open) {
      setSelectedTutor(null);
      setTutorMode("search");
      setNewTutorData({ name: "", whatsapp: "", email: "" });
      setNotes("");
      setPetForms([""]);
      setTutorError(null);
    }
  }, [open]);

  const handleCreateNewTutor = (name: string) => {
    setTutorMode("create");
    setNewTutorData({ ...newTutorData, name });
    setTutorError(null);
  };

  const handleClearTutor = () => {
    setSelectedTutor(null);
    setTutorMode("search");
    setNewTutorData({ name: "", whatsapp: "", email: "" });
    setTutorError(null);
  };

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

  const petsValid = petForms.every((pet) => pet.trim().length > 0);

  const tutorName = selectedTutor ? selectedTutor.full_name : newTutorData.name;
  const tutorWhatsapp = selectedTutor ? selectedTutor.whatsapp : newTutorData.whatsapp;
  const tutorEmail = selectedTutor ? selectedTutor.email ?? "" : newTutorData.email;
  const trimmedTutorName = tutorName.trim();
  const tutorNameError = tutorMode === "create" && trimmedTutorName.length > 0 && trimmedTutorName.length < 3
    ? "Nome do tutor deve ter pelo menos 3 caracteres"
    : null;

  const tutorReady = trimmedTutorName.length > 2 && whatsappMask(tutorWhatsapp).length >= 10;

  const canSubmit =
    Boolean(hotel?.id) &&
    allocation.status === "success" &&
    tutorReady &&
    petsValid;

  const handleSubmit = () => {
    if (!hotel?.id) {
      toast({ title: "Hotel não encontrado", description: "Finalize o cadastro do hotel antes de criar reservas.", variant: "destructive" });
      return;
    }
    if (!tutorReady) {
      setTutorError(tutorNameError ?? "Selecione um tutor existente ou preencha os dados do novo tutor.");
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
          title: "Reserva criada com sucesso",
          description: "A reserva foi criada e está confirmada.",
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

  const disabledReason = !wings.length
    ? "Cadastre pelo menos uma ala ativa antes de criar reservas internas."
    : !speciesOptions.length
      ? "Atualize as alas para aceitar pelo menos uma espécie."
      : null;

  const isMobile = useIsMobile();

  // Shared form content for both Drawer and Sheet
  const formContent = isLoading ? (
    <div className="flex h-full min-h-[400px] w-full items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      <p className="text-sm font-medium text-ink-500">Carregando disponibilidade...</p>
    </div>
  ) : (
    <div className="grid gap-6 px-6 py-6 md:grid-cols-2">
      <section className="space-y-4">
        {/* 1. TUTOR - Primary block */}
        <div className="rounded-2xl border border-brand-200 bg-brand-50/30 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-700">
            <Users className="h-4 w-4" />
            Tutor
          </div>
          <div className="mt-4 space-y-3">
            {tutorMode === "search" ? (
              <>
                <div className="space-y-1">
                  <Label htmlFor="today-tutor-search">Buscar tutor existente</Label>
                  <TutorCombobox
                    id="today-tutor-search"
                    value={selectedTutor}
                    onChange={setSelectedTutor}
                    onCreateNew={handleCreateNewTutor}
                    hotelId={hotel?.id || ""}
                    required
                    aria-invalid={!!tutorError}
                    inline
                  />
                  {tutorError && (
                    <p className="text-xs text-destructive" role="alert">{tutorError}</p>
                  )}
                  <p className="text-xs text-ink-400">Digite nome, WhatsApp ou e-mail para buscar</p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <Label htmlFor="today-tutor-name">Novo tutor</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearTutor}
                    className="text-xs"
                    aria-label="Voltar para busca de tutor"
                  >
                    ← Voltar para busca
                  </Button>
                </div>
                <Input
                  id="today-tutor-name"
                  value={newTutorData.name}
                  onChange={(event) => {
                    setTutorError(null);
                    setNewTutorData({ ...newTutorData, name: event.target.value });
                  }}
                  placeholder="Nome do tutor"
                  autoComplete="name"
                  aria-invalid={!!tutorNameError}
                />
                {tutorNameError && (
                  <p className="text-xs text-destructive" role="alert">{tutorNameError}</p>
                )}
                <Input
                  id="today-tutor-whatsapp"
                  type="tel"
                  value={newTutorData.whatsapp}
                  onChange={(event) => {
                    setTutorError(null);
                    setNewTutorData({ ...newTutorData, whatsapp: event.target.value });
                  }}
                  placeholder="WhatsApp (00) 00000-0000"
                  autoComplete="tel"
                  aria-label="WhatsApp do tutor"
                />
                <Input
                  id="today-tutor-email"
                  type="email"
                  value={newTutorData.email}
                  onChange={(event) => {
                    setTutorError(null);
                    setNewTutorData({ ...newTutorData, email: event.target.value });
                  }}
                  placeholder="E-mail (opcional)"
                  autoComplete="email"
                  aria-label="E-mail do tutor"
                />
              </>
            )}

            {selectedTutor && (
              <div className="rounded-xl bg-white p-3 border border-brand-100">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink-900">{selectedTutor.full_name}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearTutor}
                    className="md:h-6 px-2 text-xs text-ink-500"
                  >
                    Trocar
                  </Button>
                </div>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-ink-500">
                  <span>{selectedTutor.whatsapp}</span>
                  {selectedTutor.email && <span>• {selectedTutor.email}</span>}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. PERÍODO */}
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

        {/* 3. HÓSPEDES */}
        <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-700">
            <PawPrint className="h-4 w-4" />
            Hóspedes
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {speciesOptions.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setSpecies(value)}
                aria-pressed={species === value}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 ${species === value ? "border-brand-300 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-500 hover:border-ink-300"
                  }`}
              >
                <PawPrint className="h-4 w-4" />
                {value === "dog" ? "Cães" : "Gatos"}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-sm text-ink-500">Quantidade</span>
            <div className="inline-flex items-center rounded-full border border-ink-200 bg-white">
              <button
                type="button"
                className="h-11 w-11 md:h-8 md:w-8 rounded-l-full text-lg text-ink-500 transition hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => setPetCount((current) => Math.max(1, current - 1))}
                disabled={petCount <= 1}
                aria-label="Diminuir quantidade de pets"
              >
                <span aria-hidden="true">-</span>
              </button>
              <span className="w-12 text-center text-base font-semibold text-ink-900">{petCount}</span>
              <button
                type="button"
                className="h-11 w-11 md:h-8 md:w-8 rounded-r-full text-lg text-ink-500 transition hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
                onClick={() => setPetCount((current) => current + 1)}
                aria-label="Aumentar quantidade de pets"
              >
                <span aria-hidden="true">+</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4. PETS NESTA RESERVA */}
        <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
          <div className="text-sm font-semibold text-ink-700">Pets nesta reserva</div>
          <p className="mt-2 text-xs text-ink-500">Preencha os nomes para facilitar o atendimento.</p>
          <div className="mt-4 space-y-2">
            {petForms.map((value, index) => {
              const inputId = `today-pet-name-${index}`;
              return (
                <div key={inputId} className="space-y-1">
                  <Label htmlFor={inputId}>
                    Pet {index + 1}
                  </Label>
                  <Input
                    id={inputId}
                    value={value}
                    onChange={(event) =>
                      setPetForms((current) => {
                        const next = [...current];
                        next[index] = event.target.value;
                        return next;
                      })
                    }
                    placeholder="Nome do pet"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        {/* Wing/Area Selector - shown when explicit selection is required */}
        {requireExplicitSelection && wingsForSpecies.length > 0 && (
          <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-700">
              <PawPrint className="h-4 w-4" />
              Área de hospedagem
            </div>
            <p className="mt-2 text-xs text-ink-500">Selecione onde o pet será hospedado.</p>
            <div className="mt-4 space-y-2">
              {wingsForSpecies.map((wing) => (
                <button
                  key={wing.id}
                  type="button"
                  onClick={() => setSelectedWingId(wing.id)}
                  aria-pressed={selectedWingId === wing.id}
                  className={`w-full rounded-xl border px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 ${selectedWingId === wing.id
                    ? "border-brand-400 bg-brand-50 ring-1 ring-brand-200"
                    : "border-ink-200 hover:border-ink-300"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-ink-900">{wing.name}</span>
                    <span className="text-sm font-semibold text-ink-700">
                      {wing.pricing_strategy === "per_pet"
                        ? `${formatCurrency(wing.price_per_pet)}/pet`
                        : wing.pricing_strategy === "base_plus_pet"
                          ? `a partir de ${formatCurrency(wing.base_daily_rate)}`
                          : "ver preço"}
                    </span>
                  </div>
                  {wing.description && (
                    <p className="text-xs text-ink-500 mt-0.5">{wing.description}</p>
                  )}
                  {!wing.capacity_control && (
                    <Badge variant="secondary" className="mt-1 bg-amber-50 text-amber-700 text-[10px]">
                      Simplificado
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. ESTIMATIVA */}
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

        {/* 6. OBSERVAÇÕES */}
        <div className="rounded-2xl border border-ink-200 p-4 shadow-sm">
          <div className="space-y-1">
            <Label htmlFor="today-notes">
              Observações <span className="text-xs text-ink-400">(opcional)</span>
            </Label>
            <Textarea
              id="today-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              placeholder="Medicamentos, comedor separado, restrições alimentares..."
            />
          </div>
        </div>
      </section>
    </div>
  );

  const footerContent = (
    <div className="flex flex-col gap-2 text-sm text-ink-500 lg:flex-row lg:items-center lg:justify-between">
      {disabledReason ? <span className="text-destructive">{disabledReason}</span> : null}
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          onClick={handleSubmit}
          disabled={!canSubmit || isSubmitting || Boolean(disabledReason)}
          className="h-12 px-6 text-base font-semibold"
        >
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Criar reserva
        </Button>
      </div>
    </div>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="mx-auto w-full max-w-4xl rounded-t-3xl border border-ink-200 p-0 max-h-[90vh] flex flex-col">
          <DrawerHeader className="space-y-2 border-b border-ink-100 px-6 py-4 text-left shrink-0">
            <DrawerTitle>Nova reserva</DrawerTitle>
            <DrawerDescription>Cadastre pedidos internos quando o tutor entra em contato fora do site.</DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto">
            {formContent}
          </div>
          <DrawerFooter className="border-t border-ink-100 bg-ink-50/50 px-6 py-4 shrink-0">
            {footerContent}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Side Sheet
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col overflow-hidden">
        <SheetHeader className="space-y-2 border-b border-ink-100 px-6 py-4 text-left shrink-0">
          <SheetTitle>Nova reserva</SheetTitle>
          <SheetDescription>Cadastre pedidos internos quando o tutor entra em contato fora do site.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto">
          {formContent}
        </div>
        <SheetFooter className="border-t border-ink-100 bg-ink-50/50 px-6 py-4 shrink-0">
          {footerContent}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
