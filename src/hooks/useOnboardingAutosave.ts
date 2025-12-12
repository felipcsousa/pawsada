import { useEffect, useRef } from "react";
import { useAuth } from "./useAuth";
import { useOnboardingStore } from "./useOnboardingStore";
import { saveHotelDraft } from "@/lib/supabase/hotels";
import type { HotelDraftInput, HotelRecord } from "@/lib/supabase/hotels";
import { generateSlug } from "@/lib/utils/slug";
import type { Step1Data } from "@/lib/schemas/onboardingSchemas";

const requestIdleSupported = typeof window !== "undefined" && "requestIdleCallback" in window;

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
    ownerId,
  } = useOnboardingStore();

  const pendingRef = useRef<{
    timerId: number | null;
    idleId: number | null;
    payload: HotelDraftInput | null;
    payloadHash: string | null;
  }>({
    timerId: null,
    idleId: null,
    payload: null,
    payloadHash: null,
  });

  const lastSavedHashRef = useRef<string | null>(null);
  const beaconPayloadRef = useRef<HotelDraftInput | null>(null);

  useEffect(() => {
    if (!user || !step1Data) return;
    if (!ownerId || ownerId !== user.id) return;
    const step1 = step1Data!;
    const step2 = step2Data;
    const step3 = step3Data;

    const hasMinimumData =
      Boolean(step1.hotelName?.trim()) &&
      Boolean(step1.address?.cep) &&
      Boolean(step1.whatsapp) &&
      Boolean(step1.email);

    if (!hasMinimumData) return;

    const safeStep1: Step1Data = {
      hotelName: step1.hotelName?.trim() || "",
      address: {
        cep: step1.address?.cep || "",
        street: step1.address?.street || "",
        number: step1.address?.number || "",
        neighborhood: step1.address?.neighborhood || "",
        city: step1.address?.city || "",
        state: step1.address?.state || "",
        complement: step1.address?.complement,
      },
      whatsapp: step1.whatsapp || "",
      showWhatsappPublic: step1.showWhatsappPublic ?? true,
      email: step1.email || "",
      showEmailPublic: step1.showEmailPublic ?? true,
      checkInTime: step1.checkInTime ?? "14:00",
      checkOutTime: step1.checkOutTime ?? "12:00",
      showHoursPublic: step1.showHoursPublic ?? true,
    };

    const safeStep2: HotelDraftInput["step2"] | undefined = step2
      ? {
          acceptsDogs: step2.acceptsDogs ?? false,
          acceptsCats: step2.acceptsCats ?? false,
          dogSizes: step2.dogSizes ?? [],
          notes: step2.notes,
        }
      : undefined;

    const safeStep3: HotelDraftInput["step3"] | undefined = step3
      ? {
          requiresVaccination: step3.requiresVaccination,
          description: step3.description,
          showDescriptionPublic: step3.showDescriptionPublic,
          coverImageUrl: step3.coverImageUrl ?? null,
        }
      : undefined;

    const payload: HotelDraftInput = {
      id: hotelId ?? undefined,
      ownerId: user.id,
      step1: safeStep1,
      step2: safeStep2,
      step3: safeStep3,
      slug: slug ?? generateSlug(step1.hotelName),
      originalSlug: originalSlug ?? undefined,
      isPublished: false,
    };

    const payloadHash = JSON.stringify(payload);

    if (payloadHash === lastSavedHashRef.current) {
      pendingRef.current.payload = null;
      pendingRef.current.payloadHash = payloadHash;
      beaconPayloadRef.current = null;
      return;
    }

    pendingRef.current.payload = payload;
    pendingRef.current.payloadHash = payloadHash;
    beaconPayloadRef.current = payload;

    const runSave = async () => {
      const currentPayload = pendingRef.current.payload;
      const currentHash = pendingRef.current.payloadHash;
      pendingRef.current.timerId = null;
      pendingRef.current.idleId = null;

      if (!currentPayload || !currentHash) {
        return;
      }

      try {
        const draft = (await saveHotelDraft(currentPayload)) as HotelRecord | null;
        if (draft) {
          setHotelMeta({
            hotelId: draft.id,
            slug: draft.slug,
            originalSlug: draft.original_slug,
          });
        }
        lastSavedHashRef.current = currentHash;
        beaconPayloadRef.current = null;
        pendingRef.current.payload = null;
        pendingRef.current.payloadHash = currentHash;
        setLastSaveStatus(Date.now(), null);
      } catch (error) {
        setLastSaveStatus(Date.now(), error instanceof Error ? error.message : "Erro ao salvar rascunho");
      }
    };

    let cleanupTimerId: number | null = null;
    let cleanupIdleId: number | null = null;

    const scheduleSave = () => {
      if (pendingRef.current.timerId) {
        window.clearTimeout(pendingRef.current.timerId);
        pendingRef.current.timerId = null;
      }
      if (pendingRef.current.idleId && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(pendingRef.current.idleId);
        pendingRef.current.idleId = null;
      }

      if (requestIdleSupported) {
        pendingRef.current.idleId = window.requestIdleCallback(() => {
          runSave();
        }, { timeout: 4000 });
        cleanupIdleId = pendingRef.current.idleId;
      } else {
        pendingRef.current.timerId = window.setTimeout(() => {
          runSave();
        }, 2000);
        cleanupTimerId = pendingRef.current.timerId;
      }
    };

    scheduleSave();

    return () => {
      if (cleanupTimerId) {
        window.clearTimeout(cleanupTimerId);
      }
      if (cleanupIdleId && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(cleanupIdleId);
      }
    };
  }, [
    user,
    ownerId,
    step1Data,
    step2Data,
    step3Data,
    hotelId,
    slug,
    originalSlug,
    setHotelMeta,
    setLastSaveStatus,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handlePageHide = () => {
      const payload = beaconPayloadRef.current;
      if (!payload || typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
        return;
      }

      const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
      navigator.sendBeacon("/api/onboarding-autosave", blob);
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []);
}
