import { useEffect } from "react";
import { useAuth } from "./useAuth";
import { useOnboardingStore } from "./useOnboardingStore";
import { saveHotelDraft } from "@/lib/supabase/hotels";
import { generateSlug } from "@/lib/utils/slug";

export function useOnboardingAutosave() {
  const { user } = useAuth();
  const {
    step1Data,
    step2Data,
    step3Data,
    hotelId,
    slug,
    originalSlug,
    setHotelMeta,
    setLastSaveStatus,
  } = useOnboardingStore();

  useEffect(() => {
    if (!user || !step1Data) return;

    const hasMinimumData =
      Boolean(step1Data.hotelName?.trim()) &&
      Boolean(step1Data.address?.cep) &&
      Boolean(step1Data.whatsapp) &&
      Boolean(step1Data.email);

    if (!hasMinimumData) return;

    const timer = window.setTimeout(async () => {
      try {
        const draft = await saveHotelDraft({
          id: hotelId,
          ownerId: user.id,
          step1: step1Data,
          step2: step2Data ?? undefined,
          step3: step3Data
            ? {
                requiresVaccination: step3Data.requiresVaccination,
                description: step3Data.description,
                showDescriptionPublic: step3Data.showDescriptionPublic,
                coverImageUrl: step3Data.coverImageUrl ?? null,
              }
            : undefined,
          slug: slug ?? generateSlug(step1Data.hotelName),
          originalSlug: originalSlug ?? undefined,
          isPublished: false,
        });

        if (draft) {
          setHotelMeta({
            hotelId: draft.id,
            slug: draft.slug,
            originalSlug: draft.original_slug,
          });
        }
        setLastSaveStatus(Date.now(), null);
      } catch (error) {
        setLastSaveStatus(Date.now(), error instanceof Error ? error.message : "Erro ao salvar rascunho");
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [user, step1Data, step2Data, step3Data, hotelId, slug, originalSlug, setHotelMeta, setLastSaveStatus]);
}
