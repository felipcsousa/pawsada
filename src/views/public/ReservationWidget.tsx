"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { parseISO, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskedInput } from "@/components/ui/masked-input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { submitReservationRequest } from "@/views/public/serverActions";
import { useReservationSelection } from "@/hooks/useReservationSelection";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  addDaysISO,
  type WingAvailabilityPayload,
} from "@/domains/reservations";
import { wingPricingFingerprint } from "@/domains/reservations";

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

  // Determine if explicit wing selection is needed:
  // - When there are simplified mode wings (no capacity control)
  // - When there are multiple wings with different pricing configurations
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

  const isWingSelectionRequired =
    allocation.status === "unavailable" && allocation.reason === "WING_SELECTION_REQUIRED";
  const shouldShowValidationMessage = Boolean(validationMessage) && !isWingSelectionRequired;

  const [isDialogOpen, setIsDialogOpen] = useState(false);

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

  const requestNotice = (
    <div className="rounded-lg border border-ink-100 bg-ink-50 px-4 py-3 text-xs text-ink-600">
      <span className="font-semibold text-ink-800">Pedido sujeito à confirmação.</span>{" "}
      O envio cria uma solicitação para o hotel revisar disponibilidade e detalhes.
    </div>
  );

  const renderFormContent = (isMobile: boolean = false) => (
    <div className="space-y-6">
      {!isMobile && (
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-ink-600">
            <span className="text-2xl font-bold text-ink-900">
              {quote ? formatCurrency(quote.totalAmount) : "R$ --"}
            </span>{" "}
            <span className="text-ink-500 font-normal">/ total estimado</span>
          </div>
        </div>
      )}

      <div className={`rounded-xl ${!isMobile ? "border border-ink-200 shadow-sm" : "bg-ink-50/50"} overflow-hidden`}>
        <div className={`flex ${!isMobile ? "border-b border-ink-200" : "flex-col gap-px"}`}>
          <div className={`flex-1 ${!isMobile ? "border-r border-ink-200" : "bg-white"} px-4 py-3 relative transition-colors`}>
            <label htmlFor={`check-in-${isMobile ? "mobile" : "desktop"}`} className="text-[10px] font-bold uppercase tracking-wider text-ink-500 mb-1 block">Check-in</label>
            <input
              id={`check-in-${isMobile ? "mobile" : "desktop"}`}
              type="date"
              value={checkIn}
              min={availabilityStart}
              max={availabilityEnd}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full bg-transparent p-0 text-base focus:outline-none text-ink-900 font-semibold"
            />
          </div>
          <div className={`flex-1 ${!isMobile ? "" : "bg-white"} px-4 py-3 relative transition-colors`}>
            <label htmlFor={`check-out-${isMobile ? "mobile" : "desktop"}`} className="text-[10px] font-bold uppercase tracking-wider text-ink-500 mb-1 block">Check-out</label>
            <input
              id={`check-out-${isMobile ? "mobile" : "desktop"}`}
              type="date"
              value={checkOut}
              min={addDaysISO(checkIn, 1)}
              max={availabilityEnd}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full bg-transparent p-0 text-base focus:outline-none text-ink-900 font-semibold"
            />
          </div>
        </div>
        <div className={`px-4 py-3 ${!isMobile ? "hover:bg-ink-50" : "bg-white mt-px"} transition-colors flex items-center justify-between`}>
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
                className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 ${species === s ? "bg-brand-100/50 text-brand-700 ring-1 ring-brand-200" : "text-ink-400 hover:text-ink-600 hover:bg-ink-100"}`}
                title={s === "dog" ? "Cães" : "Gatos"}
                aria-pressed={species === s}
              >
                <span className="sr-only">{s === "dog" ? "Cães" : "Gatos"}</span>
                <span className="text-lg" aria-hidden="true">{s === "dog" ? "🐶" : "🐱"}</span>
              </button>
            ))}
            <div className="h-4 w-px bg-ink-200 mx-1" />
            <button
              className="h-11 w-11 flex items-center justify-center rounded-full border border-ink-200 hover:border-ink-400 disabled:opacity-50 text-ink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
              onClick={() => setPetCount(Math.max(1, petCount - 1))}
              disabled={petCount <= 1}
              aria-label="Diminuir número de pets"
            >
              <span className="h-4 w-4 flex items-center justify-center -mt-0.5" aria-hidden="true">-</span>
            </button>
            <button
              className="h-11 w-11 flex items-center justify-center rounded-full border border-ink-200 hover:border-ink-400 text-ink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
              onClick={() => setPetCount(petCount + 1)}
              aria-label="Aumentar número de pets"
            >
              <span className="h-4 w-4 flex items-center justify-center -mt-0.5" aria-hidden="true">+</span>
            </button>
          </div>
        </div>

        {/* Wing/Area Selector - shown when explicit selection is required */}
        {requireExplicitSelection && wingsForSpecies.length > 0 && (
          <div className={`px-4 py-3 ${!isMobile ? "border-t border-ink-200" : "bg-white mt-px"}`}>
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink-500 mb-2 block">
              Área de hospedagem
            </label>
            {isWingSelectionRequired && !selectedWingId ? (
              <p className="mb-2 text-xs font-medium text-ink-500">
                Escolha uma área para ver o total estimado.
              </p>
            ) : null}
            <div className="space-y-2">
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
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!isMobile && (
        <Button
          size="lg"
          className="w-full rounded-xl text-white font-semibold shadow-md transition-all active:scale-[0.98] hover:opacity-90"
          style={accentColor ? { backgroundColor: accentColor } : undefined}
          onClick={handlePreSubmit}
          disabled={allocation.status !== "success"}
        >
          Solicitar Reserva
        </Button>
      )}

      {shouldShowValidationMessage ? (
        <p className="text-center text-xs text-destructive font-medium bg-destructive/5 py-2 rounded-lg">{validationMessage}</p>
      ) : quote ? (
        <div className="space-y-3 pt-2">
          {!isMobile && (
            <div className="flex justify-between text-sm text-ink-600">
              <span className="underline decoration-ink-300">R$ {((quote.totalAmount / quote.totalNights)).toFixed(2)} x {quote.totalNights} noites</span>
              <span>{formatCurrency(quote.totalAmount)}</span>
            </div>
          )}
          {quote.allocationCount > 1 && (
            <div className="flex justify-between text-sm text-ink-600">
              <span>Taxa de ocupação múltipla</span>
              <span className="text-ink-400 text-xs">(incluso)</span>
            </div>
          )}
          {!isMobile && (
            <div className="border-t border-ink-100 pt-3 flex justify-between font-bold text-ink-900">
              <span>Total</span>
              <span>{formatCurrency(quote.totalAmount)}</span>
            </div>
          )}
        </div>
      ) : null}

      {requestNotice}

      {!isMobile && (
        <div className="flex items-center justify-center gap-2 pt-2 opacity-60" title="Suporte Pawsada em caso de problemas com sua reserva">
          <ShieldCheckIcon className="h-3 w-3" />
          <span className="text-[10px] font-medium uppercase tracking-wide">Garantia Pawsada</span>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Widget */}
      <div className="hidden md:block">
        {renderFormContent(false)}
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-10 md:hidden bg-white border-t border-ink-100 p-4 pb-8 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            {quote ? (
              <>
                <span className="block text-lg font-bold text-ink-900">{formatCurrency(quote.totalAmount)}</span>
                <span className="text-xs text-ink-500">{quote.totalNights} noites, {petCount} pet(s)</span>
              </>
            ) : (
              <span className="text-sm text-ink-600">Selecione as datas</span>
            )}
          </div>

          <Drawer>
            <DrawerTrigger asChild>
              <Button
                size="lg"
                className="rounded-xl px-8 font-semibold shadow-md active:scale-95 transition-all"
                style={accentColor ? { backgroundColor: accentColor } : undefined}
              >
                Solicitar reserva
              </Button>
            </DrawerTrigger>
            <DrawerContent aria-describedby={undefined}>
              <div className="mx-auto w-full max-w-sm flex flex-col max-h-[85vh]">
                <DrawerHeader className="shrink-0">
                  <DrawerTitle>Configurar solicitação</DrawerTitle>
                </DrawerHeader>
                <div className="p-4 pb-0 overflow-y-auto">
                  {renderFormContent(true)}
                </div>
                <DrawerFooter className="shrink-0">
                  <Button
                    onClick={handlePreSubmit}
                    disabled={allocation.status !== "success"}
                    className="w-full text-white font-bold h-12 rounded-xl text-base"
                    style={accentColor ? { backgroundColor: accentColor } : undefined}
                  >
                    Continuar
                  </Button>
                </DrawerFooter>
              </div>
            </DrawerContent>
          </Drawer>
        </div>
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
          nights: quote?.totalNights ?? 0,
        }}
        speciesOptions={speciesOptions}
        selectedSpecies={species}
        onSpeciesChange={(next) => setSpecies(next)}
        accentColor={accentColor}
        onSubmit={async (details) => {
          if (allocation.status !== "success") return false;
          const assignments = allocation.assignments;
          const multi = assignments.length > 1;
          if (details.pets.length !== petCount) {
            toast({
              title: "Dados dos pets incompletos",
              description: "Informe o nome de todos os pets antes de continuar.",
              variant: "destructive",
            });
            return false;
          }

          const petQueue = details.pets.map((pet) => ({
            name: pet.name.trim(),
            species,
          }));
          let petOffset = 0;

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
                const assignmentPets = petQueue.slice(petOffset, petOffset + assignment.petCount);
                petOffset += assignment.petCount;
                if (assignmentPets.length !== assignment.petCount) {
                  throw new Error("Os dados dos pets estão incompletos para esta reserva.");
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

            return true;
          } catch (error) {
            let title = "Erro ao enviar solicitação";
            let description = "Tente novamente mais tarde.";

            if (error instanceof Error) {
              // Rate limit detection - matches RateLimitError message pattern
              if (error.message.includes("Muitas solicitações") || error.message.includes("Aguarde")) {
                title = "Muitas tentativas";
                description = error.message;
              } else {
                description = error.message;
              }
            }

            toast({
              title,
              description,
              variant: "destructive",
              duration: 8000, // Longer duration for rate limit errors
            });
            return false;
          }
        }}
      />
    </>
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


import { useIsMobile } from "@/hooks/use-mobile";

// ... existing imports

type ReservationDetailsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: {
    checkIn: string;
    checkOut: string;
    petCount: number;
    species: string;
    totalAmount: number;
    nights: number;
  };
  onSubmit: (data: {
    name: string;
    whatsapp: string;
    email: string;
    notes: string;
    pets: Array<{ name: string }>;
  }) => Promise<boolean>;
  speciesOptions: Database["public"]["Enums"]["pet_species"][];
  selectedSpecies: Database["public"]["Enums"]["pet_species"];
  onSpeciesChange: (species: Database["public"]["Enums"]["pet_species"]) => void;
  accentColor?: string;
};

function ReservationDetailsDialog({
  open,
  onOpenChange,
  summary,
  onSubmit,
  speciesOptions,
  selectedSpecies,
  onSpeciesChange,
  accentColor,
}: ReservationDetailsDialogProps) {
  const isMobile = useIsMobile();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [petForms, setPetForms] = useState<Array<{ name: string }>>(
    () => Array.from({ length: summary.petCount }, () => ({ name: "" })),
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    setIsSubmitted(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setPetForms(Array.from({ length: summary.petCount }, () => ({ name: "" })));
  }, [open, summary.petCount]);

  useEffect(() => {
    if (!open) return;
    setPetForms((current) => {
      if (current.length === summary.petCount) return current;
      const next = [...current];
      if (summary.petCount > current.length) {
        for (let i = current.length; i < summary.petCount; i += 1) {
          next.push({ name: "" });
        }
      } else {
        next.length = summary.petCount;
      }
      return next;
    });
  }, [summary.petCount, open]);

  const handlePetFieldChange = (index: number, value: string) => {
    setPetForms((current) => {
      const next = [...current];
      next[index] = { ...next[index], name: value };
      return next;
    });
  };

  const petsValid = petForms.every((pet) => pet.name.trim().length > 0);
  const tutorValid = name.trim().length > 0 && whatsapp.trim().length > 0;
  const canSubmit = petsValid && tutorValid;
  const steps = [
    { title: "Pets", description: "Quem vai se hospedar?" },
    { title: "Responsável", description: "Como te encontrar" },
  ] as const;
  const isLastStep = stepIndex === steps.length - 1;
  const primaryDisabled = isLastStep ? !canSubmit : !petsValid;

  const handleSubmit = () => {
    if (!canSubmit) return;
    startTransition(async () => {
      const success = await onSubmit({
        name,
        whatsapp,
        email,
        notes,
        pets: petForms.map((pet) => ({ name: pet.name.trim() })),
      });
      if (success) {
        setIsSubmitted(true);
      }
    });
  };

  const handlePrimaryAction = () => {
    if (!isLastStep) {
      if (!petsValid) return;
      setStepIndex((current) => Math.min(current + 1, steps.length - 1));
      return;
    }
    handleSubmit();
  };

  const Wrapper = isMobile ? Drawer : Dialog;
  const Content = isMobile ? DrawerContent : DialogContent;
  const Header = isMobile ? DrawerHeader : DialogHeader;
  const Title = isMobile ? DrawerTitle : DialogTitle;
  const Description = isMobile ? DrawerDescription : DialogDescription;
  const Footer = isMobile ? DrawerFooter : DialogFooter;

  const contentClassName = isMobile
    ? "mx-auto w-full max-w-sm flex flex-col max-h-[85vh]"
    : "sm:max-w-md gap-0 p-0 overflow-hidden rounded-2xl max-h-[90vh] flex flex-col";

  return (
    <Wrapper open={open} onOpenChange={onOpenChange}>
      <Content className={contentClassName} aria-describedby={undefined}>
        {isSubmitted ? (
          <>
            <div className="bg-white px-6 pt-6 pb-2 shrink-0">
              <Header className="text-left space-y-1 p-0">
                <div
                  className="mb-3 flex h-11 w-11 items-center justify-center rounded-full text-white"
                  style={accentColor ? { backgroundColor: accentColor } : undefined}
                  aria-hidden="true"
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <Title className="text-lg font-bold text-ink-900">Solicitação enviada</Title>
              </Header>
            </div>
            <div className="bg-white px-6 py-4 text-sm leading-relaxed text-ink-600">
              A reserva ainda não está confirmada. O hotel entrará em contato para confirmar todos os detalhes.
            </div>
            <Footer className="p-6 pt-2 bg-white shrink-0">
              <Button
                onClick={() => onOpenChange(false)}
                className="w-full rounded-xl font-semibold shadow-sm active:scale-[0.98] transition-all"
                size="lg"
                style={accentColor ? { backgroundColor: accentColor } : undefined}
              >
                Fechar
              </Button>
            </Footer>
          </>
        ) : (
          <>
            <div className="bg-white px-6 pt-6 pb-2 shrink-0">
              <Header className="text-left space-y-1 p-0">
                <Title className="text-lg font-bold text-ink-900">Confirmar solicitação</Title>
                <div className="flex items-center gap-2 text-sm text-ink-600">
                  <span className="font-medium">{format(parseISO(summary.checkIn), "dd MMM", { locale: ptBR })}</span>
                  <span className="text-ink-300">→</span>
                  <span className="font-medium">{format(parseISO(summary.checkOut), "dd MMM", { locale: ptBR })}</span>
                  <span className="text-ink-300">•</span>
                  <span>{summary.petCount} pet(s)</span>
                </div>
              </Header>
              <div className="mt-3 rounded-lg border border-ink-100 bg-ink-50 px-3 py-2 text-xs text-ink-600">
                <span className="font-semibold text-ink-800">Solicitação de reserva.</span>{" "}
                A reserva ainda não está confirmada. O hotel entrará em contato para confirmar todos os detalhes.
              </div>
            </div>

            <div className="px-6 py-2 space-y-6 bg-white overflow-y-auto flex-1">
              {/* Steps Indicator */}
              <div className="flex items-center gap-3 pt-2">
                {steps.map((step, index) => {
                  const isActive = index === stepIndex;
                  const isCompleted = index < stepIndex;
                  return (
                    <div key={step.title} className="flex-1 flex flex-col gap-1.5 relative">
                      <div
                        className={`h-1 w-full rounded-full transition-all duration-300 ${isActive || isCompleted ? "bg-opacity-100" : "bg-ink-100"
                          }`}
                        style={isActive || isCompleted ? { backgroundColor: accentColor } : undefined}
                      />
                      <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${isActive ? "text-ink-900" : "text-ink-400"}`}>
                        {step.title}
                      </span>
                    </div>
                  )
                })}
              </div>

              {stepIndex === 0 ? (
                <div className="space-y-5">
                  {speciesOptions.length > 1 ? (
                    <div className="space-y-2">
                      <Label>Espécie</Label>
                      <p className="text-xs text-ink-500">
                        Selecione qual espécie você está hospedando nesta solicitação.
                      </p>
                      <div className="flex gap-2">
                        {speciesOptions.map((option) => {
                          const isActive = selectedSpecies === option;
                          return (
                            <Button
                              key={option}
                              type="button"
                              variant={isActive ? "default" : "outline"}
                              className={`flex-1 h-10 ${!isActive ? "text-ink-600 border-ink-200" : "text-white ring-0"}`}
                              style={isActive && accentColor ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
                              onClick={() => onSpeciesChange(option)}
                            >
                              {option === "dog" ? "Cães" : "Gatos"}
                            </Button>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}
                  <div className="space-y-3">
                    {petForms.map((pet, index) => (
                      <div key={`pet-form-${index}`} className="rounded-lg border border-ink-100 p-4 space-y-3">
                        <Badge variant="secondary">Pet {index + 1}</Badge>
                        <div className="space-y-2">
                          <Label htmlFor={`pet-name-${index}`}>Nome</Label>
                          <Input
                            id={`pet-name-${index}`}
                            value={pet.name}
                            onChange={(e) => handlePetFieldChange(index, e.target.value)}
                            placeholder="Ex: Luna"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome completo</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Como você gostaria de ser chamado?" autoComplete="name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">WhatsApp</Label>
                    <MaskedInput id="whatsapp" mask="phone" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} autoComplete="tel" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail <span className="text-ink-400 font-normal">(opcional)</span></Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Para receber o comprovante" autoComplete="email" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Observações <span className="text-ink-400 font-normal">(opcional)</span></Label>
                    <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Restrições alimentares, medicamentos, etc." className="resize-none" rows={3} />
                  </div>
                </div>
              )}
            </div>

            <Footer className="p-6 pt-2 bg-white shrink-0 gap-3 flex-col sm:flex-row">
              {stepIndex > 0 ? (
                <Button variant="ghost" onClick={() => setStepIndex((current) => Math.max(0, current - 1))} disabled={isSubmitting} className="w-full sm:w-auto">
                  Voltar
                </Button>
              ) : null}
              <Button
                onClick={handlePrimaryAction}
                disabled={isSubmitting || primaryDisabled}
                className="w-full rounded-xl font-semibold shadow-sm active:scale-[0.98] transition-all"
                size="lg"
                style={accentColor ? { backgroundColor: accentColor } : undefined}
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {isLastStep ? "Enviar solicitação" : "Continuar"}
              </Button>
            </Footer>
          </>
        )}
      </Content>
    </Wrapper>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}
