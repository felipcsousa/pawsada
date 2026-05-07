import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskedInput } from "@/components/ui/masked-input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";
import { step1Schema, type Step1Data } from "@/lib/schemas/onboardingSchemas";
import { showSuccess, showError } from "@/lib/feedback";
import { maskValue } from "@/components/ui/masked-input";
import { z } from "zod";

type Step1aContactProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

const contactSchema = z.object({
  hotelName: step1Schema.shape.hotelName,
  whatsapp: step1Schema.shape.whatsapp,
  showWhatsappPublic: step1Schema.shape.showWhatsappPublic,
  email: step1Schema.shape.email,
  showEmailPublic: step1Schema.shape.showEmailPublic,
  checkInTime: step1Schema.shape.checkInTime,
  checkOutTime: step1Schema.shape.checkOutTime,
  showHoursPublic: step1Schema.shape.showHoursPublic,
});

type ContactData = z.infer<typeof contactSchema>;

function toCanonicalForm(values: Partial<Step1Data>): Step1Data {
  const whatsapp = values.whatsapp ? values.whatsapp.replace(/\D/g, "") : "";
  return {
    hotelName: values.hotelName ?? "",
    address: {
      cep: values.address?.cep ?? "",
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

export function Step1aContact({ onFlushDraft, onExit }: Step1aContactProps) {
  const router = useRouter();
  const {
    step1Data,
    updateStep1Data,
    setCurrentSubStep,
    markStepComplete,
    lastSaveError,
    clearSaveError,
  } = useOnboardingStore();
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch, getValues, reset } = useForm<ContactData>({
    mode: "onChange",
    resolver: zodResolver(contactSchema),
    defaultValues: step1Data
      ? {
          hotelName: step1Data.hotelName,
          whatsapp: step1Data.whatsapp ? maskValue(step1Data.whatsapp, "phone") : "",
          showWhatsappPublic: step1Data.showWhatsappPublic ?? true,
          email: step1Data.email,
          showEmailPublic: step1Data.showEmailPublic ?? true,
          checkInTime: step1Data.checkInTime ?? "14:00",
          checkOutTime: step1Data.checkOutTime ?? "12:00",
          showHoursPublic: step1Data.showHoursPublic ?? true,
        }
      : {
          hotelName: "",
          whatsapp: "",
          showWhatsappPublic: true,
          email: "",
          showEmailPublic: true,
          checkInTime: "14:00",
          checkOutTime: "12:00",
          showHoursPublic: true,
        },
  });

  const isSelfUpdateRef = useRef(false);

  const hydrateFromStore = useCallback(
    (data: Step1Data) => {
      reset({
        hotelName: data.hotelName,
        whatsapp: data.whatsapp ? maskValue(data.whatsapp, "phone") : "",
        showWhatsappPublic: data.showWhatsappPublic ?? true,
        email: data.email,
        showEmailPublic: data.showEmailPublic ?? true,
        checkInTime: data.checkInTime ?? "14:00",
        checkOutTime: data.checkOutTime ?? "12:00",
        showHoursPublic: data.showHoursPublic ?? true,
      });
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

  const showWhatsappPublic = watch("showWhatsappPublic");
  const showEmailPublic = watch("showEmailPublic");
  const showHoursPublic = watch("showHoursPublic");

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

  const onSubmit = (data: ContactData) => {
    updateStep1Data(
      toCanonicalForm({
        ...step1Data,
        ...data,
      } as Partial<Step1Data>)
    );
    setCurrentSubStep(2);
    showSuccess("Dados de contato salvos!");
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
          Qual é a cara do seu hotel pet?
        </h2>
        <p className="text-sm text-ink-500 font-light">
          Preencha com seus dados principais para facilitar o contato.
        </p>
      </div>

      {lastSaveError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="hotelName" className="text-sm font-medium text-ink-900">
            Nome do hotel <span className="text-destructive">*</span>
          </Label>
          <Input
            id="hotelName"
            {...register("hotelName")}
            placeholder="Ex: Pet Paradise Hotel"
            className="h-11"
            autoComplete="organization"
            aria-invalid={!!errors.hotelName}
            aria-describedby={errors.hotelName ? "hotelName-error" : undefined}
            aria-required="true"
          />
          {errors.hotelName && (
            <p id="hotelName-error" className="text-sm text-destructive" role="alert">
              {errors.hotelName.message}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-ink-200">
          <h3 className="text-base font-semibold text-ink-900 mb-4">Contato</h3>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="whatsapp" className="text-sm font-medium text-ink-900">
                WhatsApp <span className="text-destructive">*</span>
              </Label>
              <MaskedInput
                id="whatsapp"
                mask="phone"
                {...register("whatsapp")}
                placeholder="(11) 99999-9999"
                className="h-11"
                autoComplete="tel"
                aria-invalid={!!errors.whatsapp}
                aria-describedby={errors.whatsapp ? "whatsapp-error" : undefined}
                aria-required="true"
              />
              {errors.whatsapp && (
                <p id="whatsapp-error" className="text-sm text-destructive" role="alert">
                  {errors.whatsapp.message}
                </p>
              )}
              <div className="flex items-center gap-3 pt-1">
                <Switch
                  id="showWhatsappPublic"
                  checked={showWhatsappPublic}
                  onCheckedChange={(checked) => setValue("showWhatsappPublic", checked)}
                />
                <Label htmlFor="showWhatsappPublic" className="text-sm text-ink-700 cursor-pointer">
                  Exibir na página pública
                </Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-ink-900">
                E-mail de contato <span className="text-destructive">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder="contato@seupethotel.com"
                className="h-11"
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
                aria-required="true"
              />
              {errors.email && (
                <p id="email-error" className="text-sm text-destructive" role="alert">
                  {errors.email.message}
                </p>
              )}
              <div className="flex items-center gap-3 pt-1">
                <Switch
                  id="showEmailPublic"
                  checked={showEmailPublic}
                  onCheckedChange={(checked) => setValue("showEmailPublic", checked)}
                />
                <Label htmlFor="showEmailPublic" className="text-sm text-ink-700 cursor-pointer">
                  Exibir na página pública
                </Label>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-ink-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-ink-900">Horários padrão</h3>
            <div className="flex items-center gap-2">
              <Label htmlFor="showHoursPublic" className="text-xs text-ink-500 cursor-pointer">
                Exibir
              </Label>
              <Switch
                id="showHoursPublic"
                checked={showHoursPublic}
                onCheckedChange={(checked) => setValue("showHoursPublic", checked)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="checkInTime" className="text-sm font-medium text-ink-900">
                Check-in
              </Label>
              <Input
                id="checkInTime"
                type="time"
                step={60}
                {...register("checkInTime")}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="checkOutTime" className="text-sm font-medium text-ink-900">
                Check-out
              </Label>
              <Input
                id="checkOutTime"
                type="time"
                step={60}
                {...register("checkOutTime")}
                className="h-11"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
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
              "Salvar e sair"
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
              "Continuar"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
