import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskedInput } from "@/components/ui/masked-input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";
import { step1Schema, type Step1Data } from "@/lib/schemas/onboardingSchemas";
import { fetchAddressByCEP } from "@/lib/utils/addressUtils";
import { showSuccess, showError, showWarning } from "@/lib/feedback";
import { maskValue } from "@/components/ui/masked-input";

type Step1IdentityProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

/** Convert canonical (digits-only) store values to masked format for form display. */
function toMaskedDefaults(data: Step1Data): Step1Data {
  return {
    ...data,
    address: {
      ...data.address,
      cep: data.address.cep ? maskValue(data.address.cep, "cep") : "",
      state: data.address.state ? maskValue(data.address.state, "uf") : "",
    },
    whatsapp: data.whatsapp ? maskValue(data.whatsapp, "phone") : "",
  };
}

/**
 * Convert masked form values to canonical format for store persistence.
 * Mirrors the schema's .transform() steps: cep → digits, whatsapp → digits.
 * This ensures the store always holds post-transform (canonical) values
 * regardless of whether data arrives via live-sync watch or onSubmit.
 */
function toCanonicalForm(values: Partial<Step1Data>): Step1Data {
  const cep = values.address?.cep ? values.address.cep.replace(/\D/g, "") : "";
  const whatsapp = values.whatsapp ? values.whatsapp.replace(/\D/g, "") : "";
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
    whatsapp,
    showWhatsappPublic: values.showWhatsappPublic ?? true,
    showEmailPublic: values.showEmailPublic ?? true,
    showHoursPublic: values.showHoursPublic ?? true,
    email: values.email ?? "",
    checkInTime: values.checkInTime ?? "14:00",
    checkOutTime: values.checkOutTime ?? "12:00",
  };
}

export function Step1Identity({ onFlushDraft, onExit }: Step1IdentityProps) {
  const router = useRouter();
  const { step1Data, updateStep1Data, setCurrentStep, markStepComplete, lastSaveError, clearSaveError } = useOnboardingStore();
  const [loadingCEP, setLoadingCEP] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const cepRequestIdRef = useRef(0);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch, getValues, reset } = useForm<Step1Data>({
    mode: "onChange",
    resolver: zodResolver(step1Schema),
    defaultValues: step1Data
      ? toMaskedDefaults({
        ...step1Data,
        showWhatsappPublic: step1Data.showWhatsappPublic ?? true,
        showEmailPublic: step1Data.showEmailPublic ?? true,
        showHoursPublic: step1Data.showHoursPublic ?? true,
      })
      : {
        hotelName: '',
        address: {
          cep: '',
          street: '',
          number: '',
          complement: '',
          neighborhood: '',
          city: '',
          state: ''
        },
        whatsapp: '',
        showWhatsappPublic: true,
        showEmailPublic: true,
        showHoursPublic: true,
        email: '',
        checkInTime: '14:00',
        checkOutTime: '12:00'
      }
  });

  const isSelfUpdateRef = useRef(false);

  const hydrateFromStore = useCallback((data: Step1Data) => {
    reset(toMaskedDefaults({
      ...data,
      showWhatsappPublic: data.showWhatsappPublic ?? true,
      showEmailPublic: data.showEmailPublic ?? true,
      showHoursPublic: data.showHoursPublic ?? true,
    }));
  }, [reset]);

  useEffect(() => {
    if (isSelfUpdateRef.current) {
      isSelfUpdateRef.current = false;
      return;
    }
    if (step1Data) {
      hydrateFromStore(step1Data);
    }
  }, [step1Data, hydrateFromStore]);

  const showWhatsappPublic = watch('showWhatsappPublic');
  const showEmailPublic = watch('showEmailPublic');
  const showHoursPublic = watch('showHoursPublic');

  useEffect(() => {
    const subscription = watch((values) => {
      isSelfUpdateRef.current = true;
      updateStep1Data(toCanonicalForm(values as Partial<Step1Data>));
    });
    return () => subscription.unsubscribe();
  }, [watch, updateStep1Data]);

  const handleCEPBlur = async (e: React.FocusEvent<HTMLInputElement>) => {
    const cep = e.target.value.replace(/\D/g, '');
    const currentRequestId = ++cepRequestIdRef.current;

    if (cep.length !== 8) {
      setLoadingCEP(false);
      return;
    }

    setLoadingCEP(true);
    try {
      const addressData = await fetchAddressByCEP(cep);
      if (currentRequestId !== cepRequestIdRef.current) return;
      setValue('address.street', addressData.street);
      setValue('address.neighborhood', addressData.neighborhood);
      setValue('address.city', addressData.city);
      setValue('address.state', addressData.state);
      showSuccess('Endereço encontrado!');
    } catch (error) {
      if (currentRequestId !== cepRequestIdRef.current) return;
      showError('Erro ao buscar CEP', error);
    } finally {
      if (currentRequestId === cepRequestIdRef.current) {
        setLoadingCEP(false);
      }
    }
  };

  const onSubmit = (data: Step1Data) => {
    // data comes from handleSubmit which already ran the schema transforms,
    // so cep/whatsapp are already canonical. Use toCanonicalForm for safety.
    updateStep1Data(toCanonicalForm(data));
    markStepComplete(1);
    setCurrentStep(2);
    showSuccess('Passo 1 concluído!');
  };

  const handleSaveAndExit = async () => {
    if (!onFlushDraft) {
      showError('Não foi possível salvar agora. Tente novamente.');
      return;
    }

    const values = getValues();
    // Always canonicalize before storing, regardless of schema parse outcome
    updateStep1Data(toCanonicalForm(values));

    setIsSaving(true);
    const result = await onFlushDraft();
    setIsSaving(false);

    if (result.success) {
      showSuccess('Progresso salvo!');
      if (onExit) {
        onExit();
      } else {
        router.push('/onboarding');
      }
    } else {
      showError('Erro ao salvar. Tente novamente.', undefined, 'Nao foi possivel salvar o progresso. Tente novamente.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-left">
        <h2 className="text-2xl md:text-3xl font-display font-bold text-ink-900 mb-2">
          Qual é a cara do seu hotel pet?
        </h2>
        <p className="text-base text-ink-500 font-light">
          Preencha com seus dados principais para exibir na página pública e facilitar o contato.
        </p>
      </div>

      {lastSaveError && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink-900">Erro ao salvar automaticamente</p>
              <p className="text-xs text-ink-500 mt-1">{lastSaveError}</p>
            </div>
            <Button size="sm" variant="outline" onClick={clearSaveError}>
              Dispensar
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Hotel Name */}
        <div className="space-y-2">
          <Label htmlFor="hotelName" className="text-sm font-medium text-ink-900">
            Nome do hotel <span className="text-destructive">*</span>
          </Label>
          <Input
            id="hotelName"
            {...register('hotelName')}
            placeholder="Ex: Pet Paradise Hotel"
            className="h-12"
            autoComplete="organization"
            aria-invalid={!!errors.hotelName}
            aria-describedby={errors.hotelName ? "hotelName-error" : undefined}
            aria-required="true"
          />
          {errors.hotelName && (
            <p id="hotelName-error" className="text-sm text-destructive" role="alert">{errors.hotelName.message}</p>
          )}
        </div>

        {/* Address Section */}
        <div className="pt-4 border-t border-ink-200">
          <h3 className="text-lg font-semibold text-ink-900 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-400" />
            Endereço
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cep" className="text-sm font-medium text-ink-900">
                CEP <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <MaskedInput
                  id="cep"
                  mask="cep"
                  {...register('address.cep', {
                    onBlur: (e) => handleCEPBlur(e),
                  })}
                  placeholder="00000-000"
                  className="h-12"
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
                <p id="cep-error" className="text-sm text-destructive" role="alert">{errors.address.cep.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="number" className="text-sm font-medium text-ink-900">
                Número <span className="text-destructive">*</span>
              </Label>
              <Input
                id="number"
                {...register('address.number')}
                placeholder="123"
                className="h-12"
                autoComplete="address-line2" // often street number, though line2 is sometimes apt/suite
                aria-invalid={!!errors.address?.number}
                aria-describedby={errors.address?.number ? "number-error" : undefined}
                aria-required="true"
              />
              {errors.address?.number && (
                <p id="number-error" className="text-sm text-destructive" role="alert">{errors.address.number.message}</p>
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="street" className="text-sm font-medium text-ink-900">
                Rua <span className="text-destructive">*</span>
              </Label>
              <Input
                id="street"
                {...register('address.street')}
                placeholder="Rua das Flores"
                className="h-12"
                autoComplete="address-line1"
                aria-invalid={!!errors.address?.street}
                aria-describedby={errors.address?.street ? "street-error" : undefined}
                aria-required="true"
              />
              {errors.address?.street && (
                <p id="street-error" className="text-sm text-destructive" role="alert">{errors.address.street.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="complement" className="text-sm font-medium text-ink-900">
                Complemento
              </Label>
              <Input
                id="complement"
                {...register('address.complement')}
                placeholder="Apto 101"
                className="h-12"
                autoComplete="address-line2" // Additional address info
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="neighborhood" className="text-sm font-medium text-ink-900">
                Bairro <span className="text-destructive">*</span>
              </Label>
              <Input
                id="neighborhood"
                {...register('address.neighborhood')}
                placeholder="Centro"
                className="h-12"
                autoComplete="address-level3" // Often used for neighborhood/sub-locality
                aria-invalid={!!errors.address?.neighborhood}
                aria-describedby={errors.address?.neighborhood ? "neighborhood-error" : undefined}
                aria-required="true"
              />
              {errors.address?.neighborhood && (
                <p id="neighborhood-error" className="text-sm text-destructive" role="alert">{errors.address.neighborhood.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="city" className="text-sm font-medium text-ink-900">
                Cidade <span className="text-destructive">*</span>
              </Label>
              <Input
                id="city"
                {...register('address.city')}
                placeholder="São Paulo"
                className="h-12"
                autoComplete="address-level2"
                aria-invalid={!!errors.address?.city}
                aria-describedby={errors.address?.city ? "city-error" : undefined}
                aria-required="true"
              />
              {errors.address?.city && (
                <p id="city-error" className="text-sm text-destructive" role="alert">{errors.address.city.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="state" className="text-sm font-medium text-ink-900">
                UF <span className="text-destructive">*</span>
              </Label>
              <MaskedInput
                id="state"
                mask="uf"
                {...register('address.state')}
                placeholder="SP"
                className="h-12"
                autoComplete="address-level1"
                aria-invalid={!!errors.address?.state}
                aria-describedby={errors.address?.state ? "state-error" : undefined}
                aria-required="true"
              />
              {errors.address?.state && (
                <p id="state-error" className="text-sm text-destructive" role="alert">{errors.address.state.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Contact Section */}
        <div className="pt-4 border-t border-ink-200">
          <h3 className="text-lg font-semibold text-ink-900 mb-4">Contato</h3>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="whatsapp" className="text-sm font-medium text-ink-900">
                WhatsApp <span className="text-destructive">*</span>
              </Label>
              <MaskedInput
                id="whatsapp"
                mask="phone"
                {...register('whatsapp')}
                placeholder="(11) 99999-9999"
                className="h-12"
                autoComplete="tel"
                aria-invalid={!!errors.whatsapp}
                aria-describedby={errors.whatsapp ? "whatsapp-error" : undefined}
                aria-required="true"
              />
              {errors.whatsapp && (
                <p id="whatsapp-error" className="text-sm text-destructive" role="alert">{errors.whatsapp.message}</p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <Switch
                  id="showWhatsappPublic"
                  checked={showWhatsappPublic}
                  onCheckedChange={(checked) => setValue('showWhatsappPublic', checked)}
                />
                <Label htmlFor="showWhatsappPublic" className="text-sm text-ink-700 cursor-pointer">
                  Exibir WhatsApp na página pública
                </Label>
              </div>
              <p className="text-xs text-ink-500">Tutores poderão entrar em contato diretamente</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-ink-900">
                E-mail de contato <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="contato@seupethotel.com"
                className="h-12"
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                aria-required="true"
              />
              {errors.email && (
                <p id="email-error" className="text-sm text-destructive" role="alert">{errors.email.message}</p>
              )}
              <div className="flex items-center gap-3 pt-2">
                <Switch
                  id="showEmailPublic"
                  checked={showEmailPublic}
                  onCheckedChange={(checked) => setValue('showEmailPublic', checked)}
                />
                <Label htmlFor="showEmailPublic" className="text-sm text-ink-700 cursor-pointer">
                  Exibir e-mail na página pública
                </Label>
              </div>
            </div>
          </div>
        </div>

        {/* Hours Section */}
        <div className="pt-4 border-t border-ink-200">
          <h3 className="text-lg font-semibold text-ink-900 mb-4">Horários padrão</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="checkInTime" className="text-sm font-medium text-ink-900">
                Check-in
              </Label>
              <Input
                id="checkInTime"
                type="time"
                step={60}
                {...register('checkInTime')}
                className="h-12"
                aria-invalid={!!errors.checkInTime}
                aria-describedby={errors.checkInTime ? "checkInTime-error" : undefined}
              />
              {errors.checkInTime && (
                <p id="checkInTime-error" className="text-sm text-destructive" role="alert">{errors.checkInTime.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="checkOutTime" className="text-sm font-medium text-ink-900">
                Check-out
              </Label>
              <Input
                id="checkOutTime"
                type="time"
                step={60}
                {...register('checkOutTime')}
                className="h-12"
                aria-invalid={!!errors.checkOutTime}
                aria-describedby={errors.checkOutTime ? "checkOutTime-error" : undefined}
              />
              {errors.checkOutTime && (
                <p id="checkOutTime-error" className="text-sm text-destructive" role="alert">{errors.checkOutTime.message}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 pt-3">
            <Switch
              id="showHoursPublic"
              checked={showHoursPublic}
              onCheckedChange={(checked) => setValue('showHoursPublic', checked)}
            />
            <Label htmlFor="showHoursPublic" className="text-sm text-ink-700 cursor-pointer">
              Exibir horários na página pública
            </Label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={handleSaveAndExit}
            className="sm:order-1"
            disabled={isSubmitting || isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              'Salvar e sair'
            )}
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="sm:order-2 sm:ml-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              'Continuar'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
