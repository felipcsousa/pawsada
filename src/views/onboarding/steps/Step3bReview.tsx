import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck, Check, Loader2, MapPin, PawPrint, Rocket, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useOnboardingStore } from "@/domains/onboarding";
import type { OnboardingAutosaveResult } from "@/hooks/useOnboardingAutosave";
import { showSuccess, showError } from "@/lib/feedback";
import { publishHotel, uploadHotelCover, hotelKeys } from "@/domains/hotels";
import type { HotelDraftInput } from "@/domains/hotels";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStatus } from "@/domains/onboarding";
import { generateSlug } from "@/lib/utils/slug";

const dogSizeLabels: Record<string, string> = {
  small: "Pequeno",
  medium: "Médio",
  large: "Grande",
};

type Step3bReviewProps = {
  onFlushDraft?: () => Promise<OnboardingAutosaveResult>;
  onExit?: () => void;
};

export function Step3bReview({ onFlushDraft }: Step3bReviewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { refetch: refetchOnboardingStatus } = useOnboardingStatus();
  const {
    step1Data,
    step2Data,
    step3Data,
    setCurrentSubStep,
    markStepComplete,
    slug: storeSlug,
    originalSlug,
    hotelId,
    setHotelMeta,
  } = useOnboardingStore();
  const [isPublishing, setIsPublishing] = useState(false);

  const slugInput = useMemo(() => storeSlug ?? "", [storeSlug]);

  const handleBack = () => {
    setCurrentSubStep(1);
  };

  const handlePublish = async () => {
    if (!user) {
      showError("É preciso estar autenticado para publicar.");
      return;
    }

    if (!step1Data || !step2Data || !step3Data) {
      showError("Dados incompletos. Complete os passos anteriores.");
      return;
    }

    const finalSlug = slugInput || (step1Data.hotelName ? generateSlug(step1Data.hotelName) : "");

    if (!finalSlug) {
      showError("Defina um endereço público válido.");
      return;
    }

    setIsPublishing(true);

    try {
      let coverImageUrl = step3Data.coverImageUrl ?? null;
      if (step3Data.coverImage) {
        try {
          coverImageUrl = await uploadHotelCover(step3Data.coverImage, user.id, finalSlug);
        } catch (error) {
          showError("Erro ao enviar a capa", error);
          setIsPublishing(false);
          return;
        }
      }

      if (onFlushDraft) {
        const flushResult = await onFlushDraft();
        if (!flushResult.success) {
          showError("Não foi possível salvar antes de publicar.", undefined, "Tente novamente em instantes.");
          setIsPublishing(false);
          return;
        }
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

      const published = await publishHotel({
        id: hotelId,
        ownerId: user.id,
        step1: safeStep1,
        step2: safeStep2,
        step3: {
          requiresVaccination: step3Data.requiresVaccination,
          description: step3Data.description,
          showDescriptionPublic: step3Data.showDescriptionPublic,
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

      await refetchOnboardingStatus();

      const resolvedSlug = published?.slug ?? finalSlug;
      const nextPublicUrl = `${window.location.origin}/hotel/${resolvedSlug}`;
      window.open(nextPublicUrl, "_blank", "noopener,noreferrer");

      showSuccess("Página publicada com sucesso!", "Abrindo em uma nova aba.");

      setTimeout(() => {
        router.push("/today");
      }, 1500);
    } catch (error) {
      showError("Não foi possível publicar o hotel.", error);
      setIsPublishing(false);
    }
  };

  if (!step1Data || !step2Data || !step3Data) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-500">Dados incompletos. Complete os passos anteriores.</p>
        <Button onClick={() => setCurrentSubStep(1)} className="mt-4">
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-left">
        <h2 className="text-2xl font-display font-bold text-ink-900 mb-1">
          Revise e publique
        </h2>
        <p className="text-sm text-ink-500 font-light">
          Confira as informações antes de publicar sua página.
        </p>
      </div>

      <div className="space-y-3 p-4 rounded-xl border border-ink-200 bg-surface">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink-900">{step1Data.hotelName}</h3>
          <Badge variant="outline" className="text-xs border-brand-400 text-brand-500">
            <BadgeCheck className="w-3 h-3 mr-1" />
            /hotel/{slugInput || "seu-hotel"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-ink-600">
            <MapPin className="w-3.5 h-3.5 text-ink-400" />
            <span>{step1Data.address?.city}, {step1Data.address?.state}</span>
          </div>

          <div className="flex items-center gap-1.5 text-ink-600">
            <Shield className="w-3.5 h-3.5 text-ink-400" />
            <span>{step3Data.requiresVaccination ? "Vacinação exigida" : "Sem exigência"}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <PawPrint className="w-3.5 h-3.5 text-ink-400" />
          <div className="flex gap-1.5 flex-wrap">
            {step2Data.acceptsDogs && (
              <Badge variant="outline" className="text-xs border-brand-400 text-brand-500">
                Cães{step2Data.dogSizes?.length ? `: ${step2Data.dogSizes.map((s) => dogSizeLabels[s]).join(", ")}` : ""}
              </Badge>
            )}
            {step2Data.acceptsCats && (
              <Badge variant="outline" className="text-xs border-brand-400 text-brand-500">
                Gatos
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-4">
        <Button type="button" variant="outline" onClick={handleBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>

        <Button
          type="button"
          disabled={isPublishing}
          className="sm:ml-auto"
          size="lg"
          onClick={handlePublish}
        >
          {isPublishing ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Publicando...
            </>
          ) : (
            <>
              <Rocket className="mr-2 h-5 w-5" />
              Publicar agora
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
