import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskedInput } from "@/components/ui/masked-input";
import { Label } from "@/components/ui/label";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";
import { step1Schema, type Step1Data } from "@/lib/schemas/onboardingSchemas";
import { fetchAddressByCEP } from "@/lib/utils/addressUtils";
import { showSuccess, showError } from "@/lib/feedback";
import { maskValue } from "@/components/ui/masked-input";
import { z } from "zod";

type Step1bAddressProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

const addressSchema = z.object({
  address: step1Schema.shape.address,
});

type AddressData = z.infer<typeof addressSchema>;

function toMaskedAddress(data: Step1Data): AddressData {
  return {
    address: {
      ...data.address,
      cep: data.address.cep ? maskValue(data.address.cep, "cep") : "",
      state: data.address.state ? maskValue(data.address.state, "uf") : "",
    },
  };
}

function toCanonicalForm(values: Partial<Step1Data>): Step1Data {
  const cep = values.address?.cep ? values.address.cep.replace(/\D/g, "") : "";
  return {
    hotelName: values.hotelName ?? "",
    address: {
      cep,
      street: values.address?.street ?? "",
      number: values.address?.number ?? "",
      complement: values.address?.complement,
      neighborhood: values.address?.neighborhood ?? "",
      city: values.address?.city ?? "",
      state: values.address?.state ?? "",
    },
    whatsapp: values.whatsapp ?? "",
    showWhatsappPublic: values.showWhatsappPublic ?? true,
    showEmailPublic: values.showEmailPublic ?? true,
    showHoursPublic: values.showHoursPublic ?? true,
    email: values.email ?? "",
    checkInTime: values.checkInTime ?? "14:00",
    checkOutTime: values.checkOutTime ?? "12:00",
  };
}

export function Step1bAddress({ onFlushDraft, onExit }: Step1bAddressProps) {
  const router = useRouter();
  const {
    step1Data,
    updateStep1Data,
    setCurrentStep,
    setCurrentSubStep,
    markStepComplete,
  } = useOnboardingStore();
  const [loadingCEP, setLoadingCEP] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const cepRequestIdRef = useRef(0);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch, getValues, reset } = useForm<AddressData>({
    mode: "onChange",
    resolver: zodResolver(addressSchema),
    defaultValues: step1Data
      ? toMaskedAddress(step1Data)
      : {
          address: {
            cep: "",
            street: "",
            number: "",
            complement: "",
            neighborhood: "",
            city: "",
            state: "",
          },
        },
  });

  const isSelfUpdateRef = useRef(false);

  const hydrateFromStore = useCallback(
    (data: Step1Data) => {
      reset(toMaskedAddress(data));
    },
    [reset]
  );

  useEffect(() => {
    if (isSelfUpdateRef.current) {
      isSelfUpdateRef.current = false;
      return;
    }
    if (step1Data) {
      hydrateFromStore(step1Data);
    }
  }, [step1Data, hydrateFromStore]);

  useEffect(() => {
    const subscription = watch((values) => {
      isSelfUpdateRef.current = true;
      updateStep1Data(
        toCanonicalForm({
          ...step1Data,
          ...values,
        } as Partial<Step1Data>)
      );
    });
    return () => subscription.unsubscribe();
  }, [watch, updateStep1Data, step1Data]);

  const handleCEPBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, "");
    const currentRequestId = ++cepRequestIdRef.current;
    if (cep.length !== 8) {
      setLoadingCEP(false);
      return;
    }
    setLoadingCEP(true);
    try {
      const addressData = await fetchAddressByCEP(cep);
      if (currentRequestId !== cepRequestIdRef.current) return;
      setValue("address.street", addressData.street);
      setValue("address.neighborhood", addressData.neighborhood);
      setValue("address.city", addressData.city);
      setValue("address.state", addressData.state);
      showSuccess("Endereço encontrado!");
    } catch (error) {
      if (currentRequestId !== cepRequestIdRef.current) return;
      showError("Erro ao buscar CEP", error);
    } finally {
      if (currentRequestId === cepRequestIdRef.current) {
        setLoadingCEP(false);
      }
    }
  };

  const onSubmit = (data: AddressData) => {
    updateStep1Data(
      toCanonicalForm({
        ...step1Data,
        ...data,
      } as Partial<Step1Data>)
    );
    markStepComplete(1);
    setCurrentStep(2);
    showSuccess("Passo 1 concluído!");
  };

  const handleBack = () => {
    const values = getValues();
    updateStep1Data(
      toCanonicalForm({
        ...step1Data,
        ...values,
      } as Partial<Step1Data>)
    );
    setCurrentSubStep(1);
  };

  const handleSaveAndExit = async () => {
    if (!onFlushDraft) {
      showError("Não foi possível salvar agora. Tente novamente.");
      return;
    }
    const values = getValues();
    updateStep1Data(
      toCanonicalForm({
        ...step1Data,
        ...values,
      } as Partial<Step1Data>)
    );
    setIsSaving(true);
    const result = await onFlushDraft();
    setIsSaving(false);
    if (result.success) {
      showSuccess("Progresso salvo!");
      if (onExit) {
        onExit();
      } else {
        router.push("/onboarding");
      }
    } else {
      showError("Erro ao salvar. Tente novamente.", undefined, "Não foi possível salvar o progresso.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-2xl font-display font-bold text-ink-900 mb-1">
          <MapPin className="w-6 h-6 inline-block mr-2 text-brand-400 -mt-1" />
          Endereço do hotel
        </h2>
        <p className="text-sm text-ink-500 font-light">
          O CEP preenche o endereço automaticamente.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="cep" className="text-sm font-medium text-ink-900">
              CEP <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <MaskedInput
                id="cep"
                mask="cep"
                {...register("address.cep", {
                  onBlur: (e) => handleCEPBlur(e),
                })}
                placeholder="00000-000"
                className="h-11"
                autoComplete="postal-code"
                aria-invalid={!!errors.address?.cep}
                aria-describedby={errors.address?.cep ? "cep-error" : undefined}
                aria-required="true"
              />
              {loadingCEP && (
                <Loader2 className="absolute right-3 top-3 w-5 h-5 animate-spin text-brand-400" />
              )}
            </div>
            {errors.address?.cep && (
              <p id="cep-error" className="text-sm text-destructive" role="alert">
                {errors.address.cep.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="number" className="text-sm font-medium text-ink-900">
              Número <span className="text-destructive">*</span>
            </Label>
            <Input
              id="number"
              {...register("address.number")}
              placeholder="123"
              className="h-11"
              autoComplete="address-line2"
              aria-invalid={!!errors.address?.number}
              aria-describedby={errors.address?.number ? "number-error" : undefined}
              aria-required="true"
            />
            {errors.address?.number && (
              <p id="number-error" className="text-sm text-destructive" role="alert">
                {errors.address.number.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="street" className="text-sm font-medium text-ink-900">
            Rua <span className="text-destructive">*</span>
          </Label>
          <Input
            id="street"
            {...register("address.street")}
            placeholder="Rua das Flores"
            className="h-11"
            autoComplete="address-line1"
            aria-invalid={!!errors.address?.street}
            aria-describedby={errors.address?.street ? "street-error" : undefined}
            aria-required="true"
          />
          {errors.address?.street && (
            <p id="street-error" className="text-sm text-destructive" role="alert">
              {errors.address.street.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="complement" className="text-sm font-medium text-ink-900">
              Complemento
            </Label>
            <Input
              id="complement"
              {...register("address.complement")}
              placeholder="Apto 101"
              className="h-11"
              autoComplete="address-line2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="neighborhood" className="text-sm font-medium text-ink-900">
              Bairro <span className="text-destructive">*</span>
            </Label>
            <Input
              id="neighborhood"
              {...register("address.neighborhood")}
              placeholder="Centro"
              className="h-11"
              autoComplete="address-level3"
              aria-invalid={!!errors.address?.neighborhood}
              aria-describedby={errors.address?.neighborhood ? "neighborhood-error" : undefined}
              aria-required="true"
            />
            {errors.address?.neighborhood && (
              <p id="neighborhood-error" className="text-sm text-destructive" role="alert">
                {errors.address.neighborhood.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="city" className="text-sm font-medium text-ink-900">
              Cidade <span className="text-destructive">*</span>
            </Label>
            <Input
              id="city"
              {...register("address.city")}
              placeholder="São Paulo"
              className="h-11"
              autoComplete="address-level2"
              aria-invalid={!!errors.address?.city}
              aria-describedby={errors.address?.city ? "city-error" : undefined}
              aria-required="true"
            />
            {errors.address?.city && (
              <p id="city-error" className="text-sm text-destructive" role="alert">
                {errors.address.city.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="state" className="text-sm font-medium text-ink-900">
              UF <span className="text-destructive">*</span>
            </Label>
            <MaskedInput
              id="state"
              mask="uf"
              {...register("address.state")}
              placeholder="SP"
              className="h-11"
              autoComplete="address-level1"
              aria-invalid={!!errors.address?.state}
              aria-describedby={errors.address?.state ? "state-error" : undefined}
              aria-required="true"
            />
            {errors.address?.state && (
              <p id="state-error" className="text-sm text-destructive" role="alert">
                {errors.address.state.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={handleSaveAndExit}
            disabled={isSubmitting || isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar e sair"
            )}
          </Button>

          <div className="flex gap-3 sm:ml-auto">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
            >
              Voltar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                "Continuar"
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
