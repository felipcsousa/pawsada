"use client";

import { useEffect, useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import {
  deleteWing,
  fetchWingsByHotel,
  wingKeys,
  type WingWithRelations,
  upsertWing,
} from "@/domains/wings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Loader2, PawPrint, Trash2, CheckCircle2, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Database } from "@/integrations/supabase/types";

const speciesValues = ["dog", "cat"] as const;
const sharingPolicies = [
  "exclusive",
  "same_owner",
  "mixed",
] as const;
const pricingStrategies = [
  "per_pet",
  "base_plus_pet",
  "tiered",
] as const;

const wingSchema = z
  .object({
    name: z.string().min(2, "Informe um nome").max(100, "Nome muito longo"),
    description: z.string().max(1000, "Descrição muito longa").optional().or(z.literal("")),
    allowedSpecies: z.array(z.enum(speciesValues)).min(1, "Selecione pelo menos uma espécie").max(10, "Limite de espécies atingido"),
    capacityControl: z.boolean().default(true),
    maxPets: z.coerce.number().int().positive(),
    sharingPolicy: z.enum(sharingPolicies),
    pricingStrategy: z.enum(pricingStrategies),
    baseDailyRate: z.coerce.number().nonnegative().optional(),
    pricePerPet: z.coerce.number().nonnegative().optional(),
    additionalPetRate: z.coerce.number().nonnegative().optional().or(z.nan()).transform((val) =>
      Number.isNaN(val) ? undefined : val,
    ),
    maxPetsPerReservation: z.coerce.number().int().positive().optional().or(z.nan()).transform((val) =>
      Number.isNaN(val) ? undefined : val,
    ),
    notes: z.string().max(1000, "Observações muito longas").optional().or(z.literal("")),
    isActive: z.boolean().default(true),
  })
  .superRefine((values, ctx) => {
    if (values.pricingStrategy === "per_pet") {
      if (!values.pricePerPet || values.pricePerPet <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Informe um valor por pet maior que zero.",
          path: ["pricePerPet"],
        });
      }
    }

    if (values.pricingStrategy === "base_plus_pet") {
      if (values.baseDailyRate === undefined || values.baseDailyRate <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Defina a diária base do primeiro pet.",
          path: ["baseDailyRate"],
        });
      }
    }

    // Only validate capacity limits when capacity control is enabled
    if (values.capacityControl && values.maxPetsPerReservation && values.maxPetsPerReservation > values.maxPets) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "O limite por reserva não pode exceder a capacidade total.",
        path: ["maxPetsPerReservation"],
      });
    }
  });

type WingFormValues = z.infer<typeof wingSchema>;

const defaultWingValues: WingFormValues = {
  name: "",
  description: "",
  allowedSpecies: ["dog"],
  capacityControl: true,
  maxPets: 1,
  sharingPolicy: "exclusive",
  pricingStrategy: "per_pet",
  baseDailyRate: 0,
  pricePerPet: 120,
  additionalPetRate: undefined,
  maxPetsPerReservation: undefined,
  notes: "",
  isActive: true,
};

export default function CapacitySettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [selectedWing, setSelectedWing] = useState<WingWithRelations | null>(null);
  const [isCreatingNewWing, setIsCreatingNewWing] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [wingToDelete, setWingToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: hotel } = useQuery({
    queryKey: hotelKeys.byOwner(user?.id),
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: wingKeys.byHotel(hotel?.id),
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  useEffect(() => {
    if (!wings.length) {
      setSelectedWing(null);
      return;
    }
    if (!selectedWing && !isCreatingNewWing) {
      setSelectedWing(wings[0]);
      return;
    }
    if (!selectedWing) {
      return;
    }
    const updated = wings.find((wing) => wing.id === selectedWing.id);
    if (updated && updated !== selectedWing) {
      setSelectedWing(updated);
    }
  }, [wings, selectedWing, isCreatingNewWing]);

  const form = useForm<WingFormValues>({
    resolver: zodResolver(wingSchema),
    defaultValues: defaultWingValues,
  });

  useEffect(() => {
    if (selectedWing) {
      form.reset({
        name: selectedWing.name,
        description: selectedWing.description ?? "",
        allowedSpecies: selectedWing.allowed_species,
        capacityControl: selectedWing.capacity_control,
        maxPets: selectedWing.max_pets,
        sharingPolicy: selectedWing.sharing_policy,
        pricingStrategy: selectedWing.pricing_strategy,
        baseDailyRate: selectedWing.base_daily_rate,
        pricePerPet: selectedWing.price_per_pet,
        additionalPetRate: selectedWing.additional_pet_rate ?? undefined,
        maxPetsPerReservation: selectedWing.max_pets_per_reservation ?? undefined,
        notes: selectedWing.notes ?? "",
        isActive: selectedWing.is_active,
      });
    } else {
      form.reset(defaultWingValues);
    }
  }, [form, selectedWing]);

  const openEditDrawer = (wing: WingWithRelations | null, isNew: boolean) => {
    setIsCreatingNewWing(isNew);
    setSelectedWing(wing);
    setIsEditDrawerOpen(true);
  };

  const closeEditDrawer = () => {
    setIsEditDrawerOpen(false);
    if (isMobile) {
      setSelectedWing(null);
      setIsCreatingNewWing(false);
    }
  };

  const wingMutation = useMutation({
    mutationFn: async (values: WingFormValues) => {
      if (!hotel) throw new Error("Hotel não encontrado");
      return upsertWing({
        id: selectedWing?.id,
        hotelId: hotel.id,
        name: values.name,
        description: values.description || null,
        allowedSpecies: values.allowedSpecies,
        capacityControl: values.capacityControl,
        // Keep max_pets as-is; logic ignores it when capacity_control=false
        maxPets: values.maxPets,
        sharingPolicy: values.sharingPolicy,
        pricingStrategy: values.pricingStrategy,
        baseDailyRate: values.baseDailyRate ?? 0,
        pricePerPet: values.pricePerPet ?? 0,
        additionalPetRate: values.additionalPetRate ?? null,
        // Keep maxPetsPerReservation as-is; logic ignores it when capacity_control=false
        maxPetsPerReservation: values.maxPetsPerReservation ?? null,
        allowMixedTutors: values.sharingPolicy === "mixed",
        notes: values.notes || null,
        isActive: values.isActive,
      });
    },
    onSuccess: (data) => {
      toast({ title: "Capacidade salva" });
      queryClient.invalidateQueries({ queryKey: wingKeys.byHotel(hotel?.id) });
      if (data) {
        setIsCreatingNewWing(false);
        setSelectedWing(data);
      }
      if (isMobile) {
        closeEditDrawer();
      }
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar",
        description: error instanceof Error ? error.message : "Tente novamente",
        variant: "destructive",
      });
    },
  });

  const handleDeleteWing = (wingId: string) => {
    setWingToDelete(wingId);
  };

  const confirmDelete = async () => {
    if (!wingToDelete) return;
    setIsDeleting(true);
    try {
      await deleteWing(wingToDelete);
      toast({ title: "Ala removida" });
      queryClient.invalidateQueries({ queryKey: wingKeys.byHotel(hotel?.id) });
      if (selectedWing?.id === wingToDelete) {
        setIsCreatingNewWing(false);
        setSelectedWing(null);
      }
      setWingToDelete(null);
    } catch (error) {
      toast({
        title: "Erro ao remover",
        description: error instanceof Error ? error.message : "Tente novamente",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const onSubmitWing = form.handleSubmit((values) => {
    wingMutation.mutate(values);
  });

  const pricingStrategy = form.watch("pricingStrategy");

  const showEditForm = !isMobile || isEditDrawerOpen;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold text-ink-900">Capacidade & Alas</h1>
        <p className="text-sm text-ink-500">
          Estruture suas alas para que o calendário público mostre disponibilidade real e preços atualizados.
        </p>
      </header>

      {isMobile ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-900">Alas configuradas</h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openEditDrawer(null, true)}
              className="rounded-full"
            >
              Nova ala
            </Button>
          </div>

          {loadingWings ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          ) : wings.length ? (
            <div className="space-y-3">
              {wings.map((wing) => (
                <div
                  key={wing.id}
                  data-testid="wing-item"
                  role="button"
                  tabIndex={0}
                  onClick={() => openEditDrawer(wing, false)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEditDrawer(wing, false);
                    }
                  }}
                  className="w-full rounded-2xl border border-ink-100 px-4 py-4 text-left transition hover:border-ink-200 active:bg-ink-50"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-ink-900">{wing.name}</p>
                      <p className="text-xs text-ink-500">
                        {wing.capacity_control ? `Capacidade: ${wing.max_pets} pets` : "Sem limite"}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-11 w-11 md:h-10 md:w-10 text-ink-400"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDeleteWing(wing.id);
                      }}
                      aria-label={`Remover ala ${wing.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {!wing.capacity_control && (
                      <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200">
                        Manual
                      </Badge>
                    )}
                    <Badge variant="secondary" className="bg-ink-50 text-ink-600">
                      {wing.sharing_policy === "exclusive"
                        ? "Exclusiva"
                        : wing.sharing_policy === "same_owner"
                          ? "Mesmo tutor"
                          : "Compartilhada"}
                    </Badge>
                    <Badge variant="outline" className="text-ink-500 border-ink-100">
                      {speciesLabel(wing.allowed_species)}
                    </Badge>
                    <Badge variant="outline" className="text-ink-500 border-ink-100">
                      {summarizeWingPricing(wing)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-ink-500 mb-4">Nenhuma ala cadastrada ainda.</p>
              <Button onClick={() => openEditDrawer(null, true)} className="rounded-full">
                Criar primeira ala
              </Button>
            </div>
          )}

          {isCreatingNewWing || selectedWing ? (
            <Drawer open={isEditDrawerOpen} onOpenChange={(open) => !open && closeEditDrawer()}>
              <DrawerContent className="max-h-[90vh]" aria-describedby={undefined}>
                <DrawerHeader className="text-left">
                  <DrawerTitle>
                    {selectedWing && !isCreatingNewWing ? `Editando ${selectedWing.name}` : "Nova ala"}
                  </DrawerTitle>
                </DrawerHeader>
                <div className="overflow-y-auto px-4 pb-6">
                  <WingForm
                    form={form}
                    pricingStrategy={pricingStrategy}
                    onSubmitWing={onSubmitWing}
                    isPending={wingMutation.isPending}
                    isMobile={true}
                    selectedWing={selectedWing}
                  />
                </div>
              </DrawerContent>
            </Drawer>
          ) : null}
        </section>
      ) : (
        <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Card className="p-4 space-y-4 border-ink-100">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink-900">Alas configuradas</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsCreatingNewWing(true);
                  setSelectedWing(null);
                }}
                className="rounded-full"
              >
                Nova ala
              </Button>
            </div>

            {loadingWings ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                ))}
              </div>
            ) : wings.length ? (
              <div className="space-y-3">
                {wings.map((wing) => (
                  <div
                    key={wing.id}
                    data-testid="wing-item"
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setIsCreatingNewWing(false);
                      setSelectedWing(wing);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setIsCreatingNewWing(false);
                        setSelectedWing(wing);
                      }
                    }}
                    className={`w-full rounded-2xl border px-4 py-3 text-left transition ${selectedWing?.id === wing.id
                      ? "border-brand-500 bg-brand-50"
                      : "border-ink-100 hover:border-ink-200"
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm text-ink-900">{wing.name}</p>
                        <p className="text-xs text-ink-500">
                          {wing.capacity_control
                            ? `Capacidade: ${wing.max_pets} pets`
                            : "Sem limite de capacidade"}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-11 w-11 md:h-8 md:w-8 text-ink-400"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteWing(wing.id);
                        }}
                        aria-label={`Remover ala ${wing.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {!wing.capacity_control && (
                        <Badge variant="secondary" className="bg-amber-50 text-amber-700 border-amber-200">
                          Manual
                        </Badge>
                      )}
                      <Badge variant="secondary" className="bg-ink-50 text-ink-600">
                        {wing.sharing_policy === "exclusive"
                          ? "Exclusiva"
                          : wing.sharing_policy === "same_owner"
                            ? "Mesmo tutor"
                            : "Compartilhada"}
                      </Badge>
                      <Badge variant="outline" className="text-ink-500 border-ink-100">
                        {speciesLabel(wing.allowed_species)}
                      </Badge>
                      <Badge variant="outline" className="text-ink-500 border-ink-100">
                        {summarizeWingPricing(wing)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-500">Nenhuma ala cadastrada ainda.</p>
            )}
          </Card>

          {showEditForm && (
            <Card className="p-6 space-y-8 border-ink-100">
              <div>
                <h2 className="text-base font-semibold text-ink-900">
                  {selectedWing ? `Editando ${selectedWing.name}` : "Nova ala"}
                </h2>
                <p className="text-sm text-ink-500">Defina os detalhes, limites e valores desta área de hospedagem.</p>
              </div>
              <WingForm
                form={form}
                pricingStrategy={pricingStrategy}
                onSubmitWing={onSubmitWing}
                isPending={wingMutation.isPending}
                isMobile={false}
                selectedWing={selectedWing}
              />
            </Card>
          )}
        </section>
      )}

      {selectedWing && !isMobile && (
        <Card className="p-6 border-dashed border-ink-200 bg-ink-50/60 text-sm text-ink-600">
          As configurações de alas, capacidade, espécies e preços estão ativas e funcionando. Períodos especiais
          (feriados, alta temporada) e descontos progressivos serão adicionados em breve em uma área dedicada.
        </Card>
      )}

      {isMobile ? (
        <Drawer open={!!wingToDelete} onOpenChange={(open) => !open && setWingToDelete(null)}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle>Remover ala</DrawerTitle>
              <DrawerDescription>
                Tem certeza que deseja remover esta ala? Esta ação não pode ser desfeita.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <Button variant="outline" onClick={() => setWingToDelete(null)} disabled={isDeleting}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting} isLoading={isDeleting}>
                {isDeleting ? "Removendo..." : "Remover"}
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={!!wingToDelete} onOpenChange={(open) => !open && setWingToDelete(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Remover ala</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja remover esta ala? Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setWingToDelete(null)} disabled={isDeleting}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting} isLoading={isDeleting}>
                {isDeleting ? "Removendo..." : "Remover"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function WingForm({
  form,
  pricingStrategy,
  onSubmitWing,
  isPending,
  isMobile,
  selectedWing,
}: {
  form: UseFormReturn<WingFormValues>;
  pricingStrategy: string;
  onSubmitWing: (e: React.BaseSyntheticEvent) => Promise<void>;
  isPending: boolean;
  isMobile: boolean;
  selectedWing: WingWithRelations | null;
}) {
  return (
    <form className="space-y-6" onSubmit={onSubmitWing}>
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-400">Identidade</h3>
        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="wing-name" className="text-xs font-medium text-ink-500">Nome da ala</label>
            <Input id="wing-name" placeholder="Ex: Suíte Presidencial, Canil 1..." {...form.register("name")} />
            <FormError message={form.formState.errors.name?.message} />
          </div>
          <div className="space-y-1">
            <label htmlFor="wing-notes" className="text-xs font-medium text-ink-500">Notas internas</label>
            <Input id="wing-notes" placeholder="Detalhes para a equipe (ex: ar condicionado)" {...form.register("notes")} />
          </div>
        </div>
      </div>

      <div className="h-px bg-ink-100" />

      <Collapsible
        open={form.watch("capacityControl")}
        onOpenChange={(value) => form.setValue("capacityControl", value)}
        className="space-y-3"
      >
        <div>
          <h3 id="wing-capacity-heading" className="text-xs font-bold uppercase tracking-wider text-ink-400">Capacidade</h3>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-ink-100 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-ink-400" />
            <span className="text-xs font-medium text-ink-700">Controle de Vagas</span>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-ink-600 cursor-pointer" htmlFor="cap-control">
              {form.watch("capacityControl") ? "Automático" : "Manual"}
            </label>
            <Switch
              id="cap-control"
              checked={form.watch("capacityControl")}
              onCheckedChange={(value) => form.setValue("capacityControl", value)}
            />
          </div>
        </div>

        <CollapsibleContent className="overflow-hidden transition-all duration-300 ease-in-out">
          {form.watch("capacityControl") ? (
            <div className="rounded-xl border border-brand-100 bg-brand-50/30 p-4 space-y-3">
              <p className="text-xs text-brand-700 leading-relaxed">
                O sistema bloqueará automaticamente novas reservas quando o limite for atingido.
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <NumberField labelText="Capacidade total (vagas)" name="maxPets" control={form} placeholder="Ex: 5" />
                <NumberField labelText="Limite por reserva" name="maxPetsPerReservation" control={form} placeholder="Opcional" />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
              <p className="text-sm font-medium text-amber-900">Modo Manual</p>
              {isMobile ? (
                <p className="text-xs text-amber-700">Sem limite de vagas. Seleção manual ao criar reservas.</p>
              ) : (
                <>
                  <p className="text-xs text-amber-700">Esta ala não possui limite de vagas no sistema. Ideal para hotéis com controle manual, áreas temporárias ou alas usadas ocasionalmente.</p>
                </>
              )}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>

      <div className="h-px bg-ink-100" />

      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-400">Regras</h3>
        <div className="space-y-3">
          <div className="space-y-2">
            <span id="wing-species-label" className="text-xs font-medium text-ink-500">Espécies aceitas</span>
            <div className="flex gap-3">
              {speciesValues.map((species) => {
                const checked = form.watch("allowedSpecies").includes(species);
                return (
                  <button
                    type="button"
                    key={species}
                    className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition-all min-h-[44px] ${checked
                      ? "border-brand-500 bg-brand-50 text-brand-700 font-medium shadow-sm"
                      : "border-ink-200 text-ink-500 hover:border-ink-300 bg-white"
                      }`}
                    onClick={() => toggleSpecies(form, species)}
                    aria-pressed={checked}
                  >
                    <PawPrint className="h-3.5 w-3.5" />
                    {species === "dog" ? "Cães" : "Gatos"}
                  </button>
                );
              })}
            </div>
            <FormError message={form.formState.errors.allowedSpecies?.message} />
          </div>

          <FieldSelect
            label="Política de Compartilhamento"
            options={sharingPolicies.map((policy) => ({
              label:
                policy === "exclusive"
                  ? "Exclusivo (1 família)"
                  : policy === "same_owner"
                    ? "Apenas mesmo tutor"
                    : "Compartilhado (vários tutores)",
              value: policy,
            }))}
            value={form.watch("sharingPolicy")}
            onChange={(value) => form.setValue("sharingPolicy", value as WingFormValues["sharingPolicy"])}
          />
        </div>
      </div>

      <div className="h-px bg-ink-100" />

      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-400">Precificação</h3>
        <FieldSelect
          label="Estratégia de preço"
          options={pricingStrategies.map((strategy) => ({
            label:
              strategy === "per_pet"
                ? "Valor fixo por pet"
                : strategy === "base_plus_pet"
                  ? "Valor base + extras"
                  : "Tabela progressiva",
            value: strategy,
          }))}
          value={pricingStrategy}
          onChange={(value) => form.setValue("pricingStrategy", value as WingFormValues["pricingStrategy"])}
        />

        <div className="rounded-xl bg-ink-50/50 p-4 border border-ink-100">
          {pricingStrategy === "per_pet" && (
            <NumberField labelText="Valor por pet (diária)" name="pricePerPet" control={form} />
          )}
          {pricingStrategy === "base_plus_pet" && (
            <div className="grid gap-3 md:grid-cols-2">
              <NumberField labelText="Diária base (inclui 1º pet)" name="baseDailyRate" control={form} />
              <NumberField labelText="Adicional por pet extra" name="additionalPetRate" control={form} placeholder="Opcional" />
            </div>
          )}
          {pricingStrategy === "tiered" && (
            <p className="text-sm text-ink-500 italic">Tabelas progressivas em breve.</p>
          )}
        </div>
      </div>

      <div className="h-px bg-ink-100" />

      <div className="flex items-center justify-between rounded-2xl border border-ink-100 px-4 py-3 bg-white">
        <div>
          <p className="text-sm font-medium text-ink-900">Ala Ativa</p>
          <p className="text-xs text-ink-500">Se desativada, não aparecerá para novas reservas.</p>
        </div>
        <Switch checked={form.watch("isActive")} onCheckedChange={(value) => form.setValue("isActive", value)} />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={isPending} className="h-11 px-8 rounded-full font-medium">
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {selectedWing ? "Salvar Alterações" : "Criar Ala"}
        </Button>
      </div>
    </form>
  );
}

function toggleSpecies(form: UseFormReturn<WingFormValues>, species: Database["public"]["Enums"]["pet_species"]) {
  const current = form.getValues("allowedSpecies");
  if (current.includes(species)) {
    const next = current.filter((item) => item !== species);
    form.setValue("allowedSpecies", next.length ? next : current);
  } else {
    form.setValue("allowedSpecies", [...current, species]);
  }
}

function speciesLabel(values: Database["public"]["Enums"]["pet_species"][]) {
  if (values.length === 2) return "Cães e gatos";
  return values[0] === "dog" ? "Apenas cães" : "Apenas gatos";
}

function summarizeWingPricing(wing: WingWithRelations) {
  if (wing.pricing_strategy === "per_pet") {
    return `${formatCurrencyBRL(wing.price_per_pet)} / pet`;
  }
  if (wing.pricing_strategy === "base_plus_pet") {
    return `${formatCurrencyBRL(wing.base_daily_rate)} + ${formatCurrencyBRL(
      wing.additional_pet_rate ?? 0,
    )}`;
  }
  return "Tabela progressiva";
}

type NumberFieldProps = {
  labelText: string;
  name: keyof WingFormValues;
  control: UseFormReturn<WingFormValues>;
  placeholder?: string;
};

function NumberField({ labelText, name, control, placeholder }: NumberFieldProps) {
  const {
    register,
    formState: { errors },
  } = control;

  const errorMessage = errors[name]?.message as string | undefined;

  return (
    <div className="space-y-1">
      <label htmlFor={`wing-field-${name}`} className="text-xs font-medium text-ink-500">{labelText}</label>
      <Input
        id={`wing-field-${name}`}
        type="number"
        step="0.01"
        placeholder={placeholder}
        {...register(name as keyof WingFormValues, { valueAsNumber: true })}
      />
      <FormError message={errorMessage} />
    </div>
  );
}

type FieldSelectProps = {
  label: string;
  options: Array<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
};

function FieldSelect({ label, options, value, onChange }: FieldSelectProps) {
  const selectId = `wing-select-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="space-y-1">
      <label htmlFor={selectId} className="text-xs font-medium text-ink-500">{label}</label>
      <select
        id={selectId}
        className="w-full rounded-md border border-ink-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type FormErrorProps = { message?: string };
function FormError({ message }: FormErrorProps) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatCurrencyBRL(value: number) {
  return currencyFormatter.format(value || 0);
}
