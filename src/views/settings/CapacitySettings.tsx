"use client";

import { useEffect, useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import {
  deleteWing,
  fetchWingsByHotel,
  type WingWithRelations,
  upsertWing,
} from "@/lib/supabase/wings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, PawPrint, Trash2 } from "lucide-react";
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
    name: z.string().min(2, "Informe um nome"),
    description: z.string().optional().or(z.literal("")),
    allowedSpecies: z.array(z.enum(speciesValues)).min(1, "Selecione pelo menos uma espécie"),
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
    notes: z.string().optional().or(z.literal("")),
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
  const [selectedWing, setSelectedWing] = useState<WingWithRelations | null>(null);
  const [isCreatingNewWing, setIsCreatingNewWing] = useState(false);

  const { data: hotel } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: ["hotel:wings", hotel?.id],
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
      queryClient.invalidateQueries({ queryKey: ["hotel:wings", hotel?.id] });
      if (data) {
        setIsCreatingNewWing(false);
        setSelectedWing(data);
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

  const handleDeleteWing = async (wingId: string) => {
    if (!confirm("Tem certeza que deseja remover esta ala?")) return;
    try {
      await deleteWing(wingId);
      toast({ title: "Ala removida" });
      queryClient.invalidateQueries({ queryKey: ["hotel:wings", hotel?.id] });
      if (selectedWing?.id === wingId) {
        setIsCreatingNewWing(false);
        setSelectedWing(null);
      }
    } catch (error) {
      toast({
        title: "Erro ao remover",
        description: error instanceof Error ? error.message : "Tente novamente",
        variant: "destructive",
      });
    }
  };

  const onSubmitWing = form.handleSubmit((values) => {
    wingMutation.mutate(values);
  });

  const pricingStrategy = form.watch("pricingStrategy");

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold text-ink-900">Capacidade & Alas</h1>
        <p className="text-sm text-ink-500">
          Estruture suas alas para que o calendário público mostre disponibilidade real e preços atualizados.
        </p>
      </header>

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
            <div className="flex items-center gap-2 text-sm text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
            </div>
          ) : wings.length ? (
            <div className="space-y-3">
              {wings.map((wing) => (
                <button
                  key={wing.id}
                  onClick={() => {
                    setIsCreatingNewWing(false);
                    setSelectedWing(wing);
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
                      className="h-8 w-8 text-ink-400"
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
                        Simplificado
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
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-500">Nenhuma ala cadastrada ainda.</p>
          )}
        </Card>

        <Card className="p-6 space-y-6 border-ink-100">
          <div>
            <h2 className="text-base font-semibold text-ink-900">
              {selectedWing ? `Editando ${selectedWing.name}` : "Nova ala"}
            </h2>
            <p className="text-sm text-ink-500">Defina limites, regras de compartilhamento e valores.</p>
          </div>

          <form className="space-y-4" onSubmit={onSubmitWing}>
            {/* Capacity Control Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-ink-100 px-4 py-3 bg-ink-50/50">
              <div>
                <p className="text-sm font-medium text-ink-900">Controle de capacidade</p>
                <p className="text-xs text-ink-500">
                  {form.watch("capacityControl")
                    ? "Reservas são validadas contra limites de lotação"
                    : "Modo simplificado: sem limite de pets, seleção direta"}
                </p>
              </div>
              <Switch
                checked={form.watch("capacityControl")}
                onCheckedChange={(value) => form.setValue("capacityControl", value)}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-ink-500">Nome</label>
                <Input placeholder="Suíte Azul" {...form.register("name")} />
                <FormError message={form.formState.errors.name?.message} />
              </div>
              {form.watch("capacityControl") && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-500">Capacidade máxima</label>
                  <Input type="number" min={1} {...form.register("maxPets", { valueAsNumber: true })} />
                  <FormError message={form.formState.errors.maxPets?.message} />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-ink-500">Espécies aceitas</label>
              <div className="flex gap-3">
                {speciesValues.map((species) => {
                  const checked = form.watch("allowedSpecies").includes(species);
                  return (
                    <button
                      type="button"
                      key={species}
                      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${checked ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-600"
                        }`}
                      onClick={() => toggleSpecies(form, species)}
                      aria-pressed={checked}
                    >
                      <PawPrint className="h-4 w-4" /> {species === "dog" ? "Cães" : "Gatos"}
                    </button>
                  );
                })}
              </div>
              <FormError message={form.formState.errors.allowedSpecies?.message} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FieldSelect
                label="Compartilhamento"
                options={sharingPolicies.map((policy) => ({
                  label:
                    policy === "exclusive"
                      ? "Exclusivo"
                      : policy === "same_owner"
                        ? "Mesmo tutor"
                        : "Compartilhado",
                  value: policy,
                }))}
                value={form.watch("sharingPolicy")}
                onChange={(value) => form.setValue("sharingPolicy", value as WingFormValues["sharingPolicy"])}
              />
              <FieldSelect
                label="Modelo de preço"
                options={pricingStrategies.map((strategy) => ({
                  label:
                    strategy === "per_pet"
                      ? "Por pet"
                      : strategy === "base_plus_pet"
                        ? "Base + pet extra"
                        : "Descontos",
                  value: strategy,
                }))}
                value={pricingStrategy}
                onChange={(value) => form.setValue("pricingStrategy", value as WingFormValues["pricingStrategy"])}
              />
            </div>

            {pricingStrategy === "per_pet" && (
              <div className="grid gap-4 md:grid-cols-3">
                <NumberField
                  labelText="Valor por pet"
                  name="pricePerPet"
                  control={form}
                />
              </div>
            )}

            {pricingStrategy === "base_plus_pet" && (
              <div className="grid gap-4 md:grid-cols-2">
                <NumberField
                  labelText="Diária base (1º pet)"
                  name="baseDailyRate"
                  control={form}
                />
                <NumberField
                  labelText="Adicional por pet extra"
                  name="additionalPetRate"
                  control={form}
                  placeholder="Opcional"
                />
              </div>
            )}

            {form.watch("capacityControl") && (
              <div className="grid gap-4 md:grid-cols-2">
                <NumberField
                  labelText="Máx. por reserva"
                  name="maxPetsPerReservation"
                  control={form}
                  placeholder="Opcional"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-ink-500">Notas internas</label>
              <Textarea rows={3} placeholder="Equipamentos, observações especiais..." {...form.register("notes")} />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-ink-100 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink-900">Ala ativa</p>
                <p className="text-xs text-ink-500">Quando desligada, não aparece no site público.</p>
              </div>
              <Switch checked={form.watch("isActive")} onCheckedChange={(value) => form.setValue("isActive", value)} />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={wingMutation.isPending} className="rounded-full">
                {wingMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar ala"}
              </Button>
            </div>
          </form>
        </Card>
      </section>

      {selectedWing && (
        <Card className="p-6 border-dashed border-ink-200 bg-ink-50/60 text-sm text-ink-600">
          Funcionalidades avançadas de períodos especiais e descontos progressivos estarão disponíveis em breve. Estamos
          preparando uma experiência centralizada para configurar feriados e promoções sem repetir informações em cada ala.
        </Card>
      )}
    </div>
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
      <label className="text-xs font-medium text-ink-500">{labelText}</label>
      <Input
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
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-ink-500">{label}</label>
      <select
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
