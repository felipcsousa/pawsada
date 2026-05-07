import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SpeciesToggle3D } from "@/components/onboarding/SpeciesToggle3D";
import { useOnboardingStore } from "@/hooks/useOnboardingStore";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";
import { step2Schema, type Step2Data } from "@/lib/schemas/onboardingSchemas";
import { showSuccess, showError, showWarning } from "@/lib/feedback";
import { cn } from "@/lib/utils";

type Step2SpeciesProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

export function Step2Species({ onFlushDraft, onExit }: Step2SpeciesProps) {
  const router = useRouter();
  const { step2Data, updateStep2Data, setCurrentStep, setCurrentSubStep, markStepComplete } = useOnboardingStore();
  const [isSaving, setIsSaving] = useState(false);

  const { control, handleSubmit, formState: { errors, isSubmitting }, watch, setValue, getValues } = useForm<Step2Data>({
    mode: "onChange",
    resolver: zodResolver(step2Schema),
    defaultValues: step2Data || {
      acceptsDogs: false,
      acceptsCats: false,
      dogSizes: [],
      notes: ''
    }
  });

  const acceptsDogs = watch('acceptsDogs');
  const acceptsCats = watch('acceptsCats');

  // Live-sync form values to Zustand store so data is preserved on back navigation
  useEffect(() => {
    const subscription = watch((values) => {
      updateStep2Data(values as Step2Data);
    });
    return () => subscription.unsubscribe();
  }, [watch, updateStep2Data]);

  const onSubmit = (data: Step2Data) => {
    updateStep2Data(data);
    markStepComplete(2);
    setCurrentStep(3);
    showSuccess('Passo 2 concluído!');
  };

  const handleBack = () => {
    const values = getValues();
    updateStep2Data(values);
    setCurrentSubStep(2);
    setCurrentStep(1);
  };

  const handleSkip = async () => {
    if (!onFlushDraft) {
      showError('Não foi possível salvar agora.');
      return;
    }

    const values = getValues();
    updateStep2Data(values);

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
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-2xl font-display font-bold text-ink-900 mb-1">
          Quais pets seu hotel aceita?
        </h2>
        <p className="text-sm text-ink-500 font-light">
          Escolha as espécies e portes atendidos. Isso ajuda a filtrar pedidos e comunicar expectativas.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Species Selection */}
        <fieldset className="space-y-4 border-none p-0" aria-describedby={errors.acceptsDogs ? "species-error" : undefined}>
          <legend className="text-sm font-medium text-ink-900">
            Espécies aceitas <span className="text-destructive">*</span>
          </legend>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Controller
              name="acceptsDogs"
              control={control}
              render={({ field }) => (
                <SpeciesToggle3D
                  type="dog"
                  label="Cães"
                  selected={field.value}
                  onToggle={() => {
                    field.onChange(!field.value);
                    if (field.value) {
                      const currentSizes = getValues('dogSizes');
                      if (currentSizes && currentSizes.length > 0) {
                        showWarning('Portes selecionados foram removidos.');
                      }
                      setValue('dogSizes', []);
                    }
                  }}
                />
              )}
            />

            <Controller
              name="acceptsCats"
              control={control}
              render={({ field }) => (
                <SpeciesToggle3D
                  type="cat"
                  label="Gatos"
                  selected={field.value}
                  onToggle={() => field.onChange(!field.value)}
                />
              )}
            />
          </div>

          {errors.acceptsDogs && (
            <p id="species-error" className="text-sm text-destructive" role="alert">{errors.acceptsDogs.message}</p>
          )}
        </fieldset>

        {/* Dog Sizes */}
        {acceptsDogs && (
          <fieldset className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300 border-none p-0" aria-describedby={errors.dogSizes ? "dog-sizes-error" : undefined}>
            <legend className="text-sm font-medium text-ink-900">
              Portes de cães aceitos <span className="text-destructive">*</span>
            </legend>

            <Controller
              name="dogSizes"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { value: 'small' as const, label: 'Pequeno', description: 'Até 10kg' },
                    { value: 'medium' as const, label: 'Médio', description: '10-25kg' },
                    { value: 'large' as const, label: 'Grande', description: 'Acima de 25kg' }
                  ].map((size) => {
                    const isSelected = (field.value || []).includes(size.value);

                    return (
                      <button
                        key={size.value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          const current = field.value || [];
                          const newValue = current.includes(size.value)
                            ? current.filter(s => s !== size.value)
                            : [...current, size.value];
                          field.onChange(newValue);
                        }}
                        className={cn(
                          "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                          "hover:shadow-e2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
                          isSelected
                            ? "border-brand-400 bg-brand-50"
                            : "border-ink-200 bg-white hover:border-brand-200"
                        )}
                      >
                        <div className={cn(
                          "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                          isSelected
                            ? "bg-brand-400 border-brand-400"
                            : "border-ink-300 bg-white"
                        )}>
                          {isSelected && (
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          )}
                        </div>
                        <div className="text-center">
                          <p className={cn(
                            "text-sm font-medium",
                            isSelected ? "text-brand-400" : "text-ink-900"
                          )}>
                            {size.label}
                          </p>
                          <p className="text-xs text-ink-500">{size.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            />

            {errors.dogSizes && (
              <p id="dog-sizes-error" className="text-sm text-destructive" role="alert">{errors.dogSizes.message}</p>
            )}
          </fieldset>
        )}

        {/* Notes */}
        <div className="space-y-2">
          <Label htmlFor="notes" className="text-sm font-medium text-ink-900">
            Observações rápidas (opcional)
          </Label>
          <Controller
            name="notes"
            control={control}
            render={({ field }) => (
              <Textarea
                id="notes"
                placeholder="Ex: Não aceitamos fêmeas no cio"
                className="min-h-[100px] resize-none"
                maxLength={240}
                aria-describedby={errors.notes ? "notes-count notes-error" : "notes-count"}
                {...field}
              />
            )}
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-ink-500">Máximo 240 caracteres</p>
            <p id="notes-count" className="text-xs text-ink-400">
              {watch('notes')?.length || 0}/240
            </p>
          </div>
          {errors.notes && (
            <p id="notes-error" className="text-sm text-destructive" role="alert">{errors.notes.message}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={handleSkip}
            className="sm:ml-auto"
            disabled={isSubmitting || isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              'Pular por agora'
            )}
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
              'Continuar'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
