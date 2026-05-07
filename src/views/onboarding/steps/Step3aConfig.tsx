import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, CheckCircle2, Loader2, Upload, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useOnboardingStore } from "@/domains/onboarding";
import { step3Schema, type Step3Data } from "@/domains/onboarding";
import { showError, showWarning } from "@/lib/feedback";
import { generateSlug } from "@/lib/utils/slug";
import { checkSlugAvailability } from "@/domains/hotels";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";

const normalizeStep3Values = (values: Partial<Step3Data>): Step3Data => ({
  requiresVaccination: values.requiresVaccination ?? true,
  description: values.description ?? "",
  showDescriptionPublic: values.showDescriptionPublic ?? true,
  coverImage: values.coverImage,
  coverImageUrl: values.coverImageUrl ?? null,
});

type Step3aConfigProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

export function Step3aConfig({ onFlushDraft, onExit }: Step3aConfigProps) {
  const {
    step1Data,
    step3Data,
    updateStep3Data,
    setCurrentStep,
    setCurrentSubStep,
    slug,
    originalSlug,
    hotelId,
    updateSlug,
    lastSaveError,
    clearSaveError,
  } = useOnboardingStore();

  const [imagePreview, setImagePreview] = useState<string | null>(step3Data?.coverImageUrl ?? null);
  const initialSlug = useMemo(
    () => slug ?? (step1Data?.hotelName ? generateSlug(step1Data.hotelName) : ""),
    [slug, step1Data?.hotelName]
  );
  const [slugInput, setSlugInput] = useState(initialSlug);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugValid, setSlugValid] = useState<boolean | null>(null);
  const slugCheckTimerRef = useRef<NodeJS.Timeout | null>(null);
  const slugCheckIdRef = useRef(0);

  useEffect(() => {
    if (slug && slug !== slugInput) {
      setSlugInput(slug);
    }
  }, [slug, slugInput]);

  const { control, handleSubmit, formState: { errors, isSubmitting }, watch, setValue, getValues } = useForm<Step3Data>({
    mode: "onChange",
    resolver: zodResolver(step3Schema),
    defaultValues: step3Data
      ? {
          ...step3Data,
          showDescriptionPublic: step3Data.showDescriptionPublic ?? true,
          coverImageUrl: step3Data.coverImageUrl ?? null,
        }
      : {
          requiresVaccination: true,
          description: "",
          showDescriptionPublic: true,
          coverImage: undefined,
          coverImageUrl: null,
        },
  });

  const requiresVaccination = watch("requiresVaccination");
  const description = watch("description");
  const coverImage = watch("coverImage");
  const coverImageUrl = watch("coverImageUrl");
  const showDescriptionPublic = watch("showDescriptionPublic");

  useEffect(() => {
    updateStep3Data(normalizeStep3Values(getValues()));
    const subscription = watch((values) => {
      updateStep3Data(normalizeStep3Values(values as Partial<Step3Data>));
    });
    return () => subscription.unsubscribe();
  }, [watch, getValues, updateStep3Data]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setValue("coverImage", file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setValue("coverImage", undefined);
    setValue("coverImageUrl", null);
    setImagePreview(null);
  };

  const checkSlugDebounced = useCallback(
    (slugToCheck: string) => {
      if (slugCheckTimerRef.current) {
        clearTimeout(slugCheckTimerRef.current);
      }
      const currentCheckId = ++slugCheckIdRef.current;
      if (!slugToCheck || slugToCheck.length < 3) {
        setSlugChecking(false);
        setSlugValid(null);
        setSlugError(null);
        return;
      }
      setSlugChecking(true);
      setSlugValid(null);
      slugCheckTimerRef.current = setTimeout(async () => {
        try {
          const result = await checkSlugAvailability(slugToCheck, hotelId ?? undefined);
          if (currentCheckId !== slugCheckIdRef.current) return;
          setSlugError(result.available ? null : "Esse endereço já está em uso.");
          setSlugValid(result.available);
        } catch {
          if (currentCheckId !== slugCheckIdRef.current) return;
          setSlugError("Erro ao verificar disponibilidade.");
          setSlugValid(false);
        } finally {
          if (currentCheckId === slugCheckIdRef.current) {
            setSlugChecking(false);
          }
        }
      }, 500);
    },
    [hotelId]
  );

  const handleSlugChange = (value: string) => {
    const formatted = generateSlug(value);
    setSlugInput(formatted);
    updateSlug(formatted);
    setSlugError(null);
    checkSlugDebounced(formatted);
  };

  const onSubmit = (data: Step3Data) => {
    if (slugChecking) {
      showWarning("Aguarde a verificação do endereço.");
      return;
    }
    if (slugError || (slugInput && slugValid !== true)) {
      showWarning("Corrija o endereço da página antes de continuar.");
      return;
    }
    if (slugInput && !slugValid) {
      showWarning("Endereço indisponível. Escolha outro.");
      return;
    }
    updateStep3Data(normalizeStep3Values(data));
    setCurrentSubStep(2);
  };

  const handleBack = () => {
    updateStep3Data(normalizeStep3Values(getValues()));
    setCurrentStep(2);
  };

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-2xl font-display font-bold text-ink-900 mb-1">
          Falta pouco! Defina seus requisitos.
        </h2>
        <p className="text-sm text-ink-500 font-light">
          Configure sua página pública. Você poderá editar depois.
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
          <Label htmlFor="slug" className="text-sm font-medium text-ink-900">
            Endereço da página pública
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <div className="flex-1 relative">
              <Input
                id="slug"
                value={slugInput}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="ex: pet-paradise"
                aria-describedby="slug-hint"
                aria-invalid={!!slugError}
                className={`h-11 pr-10 ${slugError ? "border-destructive" : slugValid ? "border-success" : ""}`}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {slugChecking && <Loader2 className="h-4 w-4 animate-spin text-ink-400" />}
                {!slugChecking && slugValid === true && <CheckCircle2 className="h-4 w-4 text-success" />}
                {!slugChecking && slugValid === false && <XCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-500">
              <BadgeCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
              <span>/hotel/{slugInput || "seu-hotel"}</span>
            </div>
          </div>
          {slugError ? (
            <p id="slug-hint" className="text-sm text-destructive" role="alert">{slugError}</p>
          ) : slugChecking ? (
            <p id="slug-hint" className="text-xs text-ink-400" aria-live="polite">Verificando disponibilidade...</p>
          ) : slugValid ? (
            <p id="slug-hint" className="text-xs text-success">Endereço disponível!</p>
          ) : (
            <p id="slug-hint" className="text-xs text-ink-500">Endereço usado para compartilhar com tutores.</p>
          )}
        </div>

        <div className="space-y-3 p-4 bg-surface rounded-xl border border-ink-200">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <Label htmlFor="requiresVaccination" className="text-sm font-medium text-ink-900 cursor-pointer">
                Exigir carteirinha de vacinação em dia
              </Label>
              <p className="text-xs text-ink-500 mt-1">
                O tutor apenas confirma se as vacinas estão em dia
              </p>
            </div>
            <Controller
              name="requiresVaccination"
              control={control}
              render={({ field }) => (
                <Switch
                  id="requiresVaccination"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description" className="text-sm font-medium text-ink-900">
            Descreva seu hotel em até 240 caracteres <span className="text-destructive">*</span>
          </Label>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <Textarea
                id="description"
                placeholder="Ex: Hotel boutique para cães de pequeno porte, com suítes individuais climatizadas."
                className="min-h-[100px] resize-none"
                maxLength={240}
                {...field}
              />
            )}
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-ink-500">
              {(description?.length ?? 0) < 40 ? "Mínimo 40 caracteres" : "Ótimo!"}
            </p>
            <p className="text-xs text-ink-400">{description?.length ?? 0}/240</p>
          </div>
          {errors.description && (
            <p className="text-sm text-destructive" role="alert">{errors.description.message}</p>
          )}
          <div className="flex items-center gap-3 pt-1">
            <Switch
              id="showDescriptionPublic"
              checked={showDescriptionPublic}
              onCheckedChange={(checked) => setValue("showDescriptionPublic", checked)}
            />
            <Label htmlFor="showDescriptionPublic" className="text-sm text-ink-700 cursor-pointer">
              Exibir descrição na página pública
            </Label>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium text-ink-900">Foto de capa (opcional)</Label>
          {imagePreview ? (
            <div className="relative rounded-xl overflow-hidden border-2 border-ink-200">
              <img src={imagePreview} alt="Preview da capa" className="w-full h-36 object-cover" />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={removeImage}
                className="absolute top-2 right-2"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <label
              htmlFor="coverImage"
              className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-ink-200 rounded-xl cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-colors"
            >
              <Upload className="w-6 h-6 text-ink-400" />
              <p className="text-sm font-medium text-ink-700">Clique para escolher uma imagem</p>
              <p className="text-xs text-ink-500">JPG, PNG ou WebP - Máximo 5MB</p>
              <input
                id="coverImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          )}
          {errors.coverImage && (
            <p className="text-sm text-destructive" role="alert">{errors.coverImage.message}</p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Button type="button" variant="outline" onClick={handleBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <Button type="submit" disabled={isSubmitting} className="sm:ml-auto">
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Revisar e publicar"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
