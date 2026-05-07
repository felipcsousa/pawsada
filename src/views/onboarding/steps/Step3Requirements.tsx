import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, CheckCircle2, ExternalLink, Loader2, Rocket, Upload, X, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { OnboardingSummary } from "@/components/onboarding/OnboardingSummary";
import { useOnboardingStore } from "@/domains/onboarding";
import { step3Schema, type Step3Data } from "@/domains/onboarding";
import { toast } from "sonner";
import { generateSlug } from "@/lib/utils/slug";
import { checkSlugAvailability, hotelKeys, publishHotel, uploadHotelCover } from "@/domains/hotels";
import type { HotelDraftInput } from "@/domains/hotels";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStatus } from "@/domains/onboarding";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";

const normalizeStep3Values = (values: Partial<Step3Data>): Step3Data => ({
  requiresVaccination: values.requiresVaccination ?? true,
  description: values.description ?? "",
  showDescriptionPublic: values.showDescriptionPublic ?? true,
  coverImage: values.coverImage,
  coverImageUrl: values.coverImageUrl ?? null,
});

type Step3RequirementsProps = {
  onExit?: () => void;
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
};

export function Step3Requirements({ onExit, onFlushDraft }: Step3RequirementsProps) {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { refetch: refetchOnboardingStatus } = useOnboardingStatus();
  const {
    step1Data,
    step2Data,
    step3Data,
    updateStep3Data,
    setCurrentStep,
    markStepComplete,
    slug,
    originalSlug,
    hotelId,
    updateSlug,
    setHotelMeta,
    lastSaveError,
    clearSaveError,
  } = useOnboardingStore();
  const [imagePreview, setImagePreview] = useState<string | null>(step3Data?.coverImageUrl ?? null);
  const initialSlug = useMemo(() => slug ?? (step1Data?.hotelName ? generateSlug(step1Data.hotelName) : ""), [slug, step1Data?.hotelName]);
  const [slugInput, setSlugInput] = useState(initialSlug);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugValid, setSlugValid] = useState<boolean | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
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
        coverImageUrl: step3Data.coverImageUrl ?? null
      }
      : {
        requiresVaccination: true,
        description: '',
        showDescriptionPublic: true,
        coverImage: undefined,
        coverImageUrl: null
      }
  });

  const requiresVaccination = watch('requiresVaccination');
  const description = watch('description');
  const coverImage = watch('coverImage');
  const coverImageUrl = watch('coverImageUrl');
  const showDescriptionPublic = watch('showDescriptionPublic');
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
      setValue('coverImage', file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setValue('coverImage', undefined);
    setValue('coverImageUrl', null);
    setImagePreview(null);
  };

  // Debounced slug availability check
  const checkSlugDebounced = useCallback((slugToCheck: string) => {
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
        setSlugError(result.available ? null : 'Esse endereço já está em uso.');
        setSlugValid(result.available);
      } catch {
        if (currentCheckId !== slugCheckIdRef.current) return;
        setSlugError('Erro ao verificar disponibilidade.');
        setSlugValid(false);
      } finally {
        if (currentCheckId === slugCheckIdRef.current) {
          setSlugChecking(false);
        }
      }
    }, 500);
  }, [hotelId]);

  const handleSlugChange = (value: string) => {
    const formatted = generateSlug(value);
    setSlugInput(formatted);
    updateSlug(formatted);
    setSlugError(null);
    checkSlugDebounced(formatted);
  };

  const handleBack = () => {
    setCurrentStep(2);
  };

  const handleSaveDraft = () => {
    if (lastSaveError) {
      toast.error('Resolva o erro de salvamento automático antes de sair.');
      return;
    }
    updateStep3Data(normalizeStep3Values(getValues()));
    toast.success('Rascunho salvo! Você pode finalizar depois.');
    if (onExit) {
      onExit();
    } else {
      router.push('/onboarding');
    }
  };

  const onSubmitPublish = async (data: Step3Data) => {
    if (!user) {
      toast.error('É preciso estar autenticado para publicar.');
      return;
    }

    if (lastSaveError) {
      toast.error('Resolva o erro de salvamento automático antes de publicar.');
      return;
    }

    if (!step1Data || !step2Data) {
      toast.error('Dados incompletos. Por favor, complete os passos anteriores.');
      return;
    }

    const finalSlug = slugInput || generateSlug(step1Data.hotelName);

    if (!finalSlug) {
      toast.error('Defina um endereço público válido.');
      return;
    }

    try {
      setSlugError(null);
      const slugCheck = await checkSlugAvailability(finalSlug, hotelId ?? undefined);
      if (!slugCheck.available) {
        setSlugError('Esse endereço já está em uso.');
        const suggestionText = slugCheck.suggestions.slice(0, 2).join(' ou ');
        toast.error(`Slug indisponível. Tente: ${suggestionText}`);
        if (slugCheck.suggestions[0]) {
          const suggestion = slugCheck.suggestions[0];
          setSlugInput(suggestion);
          updateSlug(suggestion);
        }
        return;
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível verificar o slug.');
      return;
    }

    let coverImageUrl = data.coverImageUrl ?? null;
    if (data.coverImage) {
      try {
        coverImageUrl = await uploadHotelCover(data.coverImage, user.id, finalSlug);
        setValue('coverImageUrl', coverImageUrl);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Erro ao enviar a capa');
        return;
      }
    }

    updateStep3Data({ ...data, coverImageUrl });

    try {
      if (!step1Data || !step2Data) {
        toast.error("Dados incompletos para publicar.");
        return;
      }

      const safeStep1: HotelDraftInput["step1"] = {
        hotelName: step1Data.hotelName?.trim() || "",
        address: {
          cep: step1Data.address?.cep || "",
          street: step1Data.address?.street || "",
          number: step1Data.address?.number || "",
          neighborhood: step1Data.address?.neighborhood || "",
          city: step1Data.address?.city || "",
          state: step1Data.address?.state || "",
        },
        whatsapp: step1Data.whatsapp || "",
        showWhatsappPublic: step1Data.showWhatsappPublic ?? true,
        email: step1Data.email || "",
        showEmailPublic: step1Data.showEmailPublic ?? true,
        checkInTime: step1Data.checkInTime ?? "14:00",
        checkOutTime: step1Data.checkOutTime ?? "12:00",
        showHoursPublic: step1Data.showHoursPublic ?? true,
      };

      const safeStep2: HotelDraftInput["step2"] = {
        acceptsDogs: step2Data.acceptsDogs ?? false,
        acceptsCats: step2Data.acceptsCats ?? false,
        dogSizes: step2Data.dogSizes ?? [],
        notes: step2Data.notes,
      };

      if (onFlushDraft) {
        const flushResult = await onFlushDraft();
        if (!flushResult.success) {
          toast.error(flushResult.error || "Não foi possível salvar as alterações antes de publicar.");
          return;
        }
      }

      const published = await publishHotel({
        id: hotelId,
        ownerId: user.id,
        step1: safeStep1,
        step2: safeStep2,
        step3: {
          requiresVaccination: data.requiresVaccination,
          description: data.description,
          showDescriptionPublic: data.showDescriptionPublic,
          coverImageUrl,
        },
        slug: finalSlug,
        originalSlug: originalSlug ?? undefined,
        isPublished: true,
      });

      markStepComplete(3);

      if (published) {
        setHotelMeta({
          hotelId: published.id,
          slug: published.slug,
          originalSlug: published.original_slug,
        });
        queryClient.setQueryData(hotelKeys.byOwner(user.id), published);
      }

      const resolvedSlug = published?.slug ?? finalSlug;
      const nextPublicUrl = `${window.location.origin}/hotel/${resolvedSlug}`;
      setPublishedUrl(nextPublicUrl);
      window.open(nextPublicUrl, "_blank", "noopener,noreferrer");

      await refetchOnboardingStatus();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível publicar o hotel.');
    }
  };

  if (!step1Data || !step2Data) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-500">Por favor, complete os passos anteriores primeiro.</p>
        <Button onClick={() => setCurrentStep(1)} className="mt-4">
          Voltar ao início
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-left">
        <h2 className="text-2xl md:text-3xl font-display font-bold text-ink-900 mb-2">
          Falta pouco! Defina seus requisitos.
        </h2>
        <p className="text-base text-ink-500 font-light">
          Revise e publique sua página pública. Ela poderá ser editada depois.
        </p>
      </div>

      {publishedUrl && (
        <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink-900">Página publicada com sucesso</p>
              <p className="text-xs text-ink-500">
                Abra a página pública em uma nova aba para conferir.
              </p>
            </div>
            <Button size="sm" variant="outline" asChild className="rounded-full">
              <a href={publishedUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                Visualizar página pública
              </a>
            </Button>
          </div>
        </div>
      )}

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

      <form onSubmit={handleSubmit(onSubmitPublish)} className="space-y-6">
        {/* Slug / URL */}
        <div className="space-y-2">
          <Label htmlFor="slug" className="text-sm font-medium text-ink-900">
            Endereço da página pública
          </Label>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
            <div className="flex-1 relative">
              <Input
                id="slug"
                value={slugInput}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="ex: pet-paradise"
                aria-describedby="slug-hint"
                aria-invalid={!!slugError}
                className={`h-11 pr-10 ${slugError ? 'border-destructive' : slugValid ? 'border-success' : ''}`}
              />
              {/* Validation status indicator */}
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {slugChecking && (
                  <Loader2 className="h-4 w-4 animate-spin text-ink-400" />
                )}
                {!slugChecking && slugValid === true && (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                )}
                {!slugChecking && slugValid === false && (
                  <XCircle className="h-4 w-4 text-destructive" />
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-500">
              <BadgeCheck className="h-4 w-4 text-brand-400" aria-hidden="true" />
              <span>/hotel/{slugInput || 'seu-hotel'}</span>
            </div>
          </div>
          {slugError ? (
            <p id="slug-hint" className="text-sm text-destructive" role="alert">{slugError}</p>
          ) : slugChecking ? (
            <p id="slug-hint" className="text-xs text-ink-400" aria-live="polite">Verificando disponibilidade...</p>
          ) : slugValid ? (
            <p id="slug-hint" className="text-xs text-success">Endereço disponível!</p>
          ) : (
            <p id="slug-hint" className="text-xs text-ink-500">
              Endereço usado para compartilhar com tutores. O slug será travado após publicar.
            </p>
          )}
        </div>

        {/* Vaccination Requirement */}
        <div className="space-y-4 p-6 bg-surface rounded-xl border border-ink-200">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <Label htmlFor="requiresVaccination" className="text-sm font-medium text-ink-900 cursor-pointer">
                Exigir carteirinha de vacinação em dia
              </Label>
              <p className="text-xs text-ink-500 mt-1">
                Na página pública, o tutor apenas confirma se as vacinas estão em dia (não precisa enviar foto)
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

        {/* Description */}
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
                placeholder="Ex: Hotel boutique para cães de pequeno porte, com suítes individuais climatizadas e área de lazer exclusiva. Atendimento personalizado 24h."
                className="min-h-[120px] resize-none"
                maxLength={240}
                {...field}
              />
            )}
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-ink-500">
              {(description?.length ?? 0) < 40 ? 'Mínimo 40 caracteres' : 'Ótimo!'}
            </p>
            <p className="text-xs text-ink-400">
              {description?.length ?? 0}/240
            </p>
          </div>
          {errors.description && (
            <p className="text-sm text-destructive" role="alert">{errors.description.message}</p>
          )}
          <div className="flex items-center gap-3 pt-2">
            <Switch
              id="showDescriptionPublic"
              checked={showDescriptionPublic}
              onCheckedChange={(checked) => setValue('showDescriptionPublic', checked)}
            />
            <Label htmlFor="showDescriptionPublic" className="text-sm text-ink-700 cursor-pointer">
              Exibir descrição na página pública
            </Label>
          </div>
        </div>

        {/* Cover Image */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-ink-900">
            Foto de capa (opcional)
          </Label>

          {imagePreview ? (
            <div className="relative rounded-xl overflow-hidden border-2 border-ink-200">
              <img
                src={imagePreview}
                alt="Preview da capa"
                className="w-full h-48 object-cover"
              />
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
              className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-ink-200 rounded-xl cursor-pointer hover:border-brand-400 hover:bg-brand-50 transition-colors"
            >
              <Upload className="w-8 h-8 text-ink-400" />
              <p className="text-sm font-medium text-ink-700">Clique para escolher uma imagem</p>
              <p className="text-xs text-ink-500">JPG, PNG ou WebP • Máximo 5MB</p>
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

        {/* Summary */}
        <div className="pt-6">
          <OnboardingSummary
            step1Data={step1Data}
            step2Data={step2Data}
            step3Data={{
              requiresVaccination,
              description: description || '',
              showDescriptionPublic,
              coverImage,
              coverImageUrl
            }}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-ink-200">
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
            variant="secondary"
            onClick={handleSaveDraft}
            disabled={Boolean(lastSaveError)}
          >
            Salvar como rascunho
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting || Boolean(lastSaveError) || !!publishedUrl}
            className="sm:ml-auto"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Publicando...
              </>
            ) : publishedUrl ? (
              <>
                <CheckCircle2 className="mr-2 h-5 w-5" />
                Publicado
              </>
            ) : (
              <>
                <Rocket className="mr-2 h-5 w-5" />
                Publicar agora
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
