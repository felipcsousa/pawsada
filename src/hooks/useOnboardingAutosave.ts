import { useCallback, useEffect, useRef } from "react";
import { useAuth } from "./useAuth";
import { useOnboardingStore } from "./useOnboardingStore";
import { saveHotelDraft, fetchHotelByOwner } from "@/domains/hotels";
import type { HotelDraftInput, HotelRecord } from "@/domains/hotels";
import { generateSlug } from "@/lib/utils/slug";
import type { Step1Data } from "@/lib/schemas/onboardingSchemas";

const requestIdleSupported = typeof window !== "undefined" && "requestIdleCallback" in window;

export type OnboardingAutosaveResult = { success: boolean; error?: string };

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

  // Build current payload if minimum data exists
  const buildPayload = useCallback((): HotelDraftInput | null => {
    if (!user || !step1Data || !ownerId || ownerId !== user.id) return null;

    const step1 = step1Data;

    const hasMinimumData =
      Boolean(step1.hotelName?.trim()) &&
      Boolean(step1.address?.cep) &&
      Boolean(step1.whatsapp) &&
      Boolean(step1.email);

    if (!hasMinimumData) return null;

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

    const safeStep2: HotelDraftInput["step2"] | undefined = step2Data
      ? {
        acceptsDogs: step2Data.acceptsDogs ?? false,
        acceptsCats: step2Data.acceptsCats ?? false,
        dogSizes: step2Data.dogSizes ?? [],
        notes: step2Data.notes,
      }
      : undefined;

    const safeStep3: HotelDraftInput["step3"] | undefined = step3Data
      ? {
        requiresVaccination: step3Data.requiresVaccination,
        description: step3Data.description,
        showDescriptionPublic: step3Data.showDescriptionPublic,
        coverImageUrl: step3Data.coverImageUrl ?? null,
      }
      : undefined;

    return {
      id: hotelId ?? undefined,
      ownerId: user.id,
      step1: safeStep1,
      step2: safeStep2,
      step3: safeStep3,
      slug: slug ?? generateSlug(step1.hotelName),
      originalSlug: originalSlug ?? undefined,
      isPublished: false,
    };
  }, [user, ownerId, step1Data, step2Data, step3Data, hotelId, slug, originalSlug]);

  // Core save function - can be called immediately or scheduled
  const executeSave = useCallback(async (payload: HotelDraftInput, payloadHash: string): Promise<OnboardingAutosaveResult> => {
    try {
      // Fetch existing hotel to preserve server-only fields (e.g., accent_color)
      const existingHotel = await fetchHotelByOwner(payload.ownerId);
      const payloadWithPreservedFields = {
        ...payload,
        accentColor: existingHotel?.accent_color ?? null,
        isPublished: existingHotel?.is_published || payload.isPublished,
      };

      const draft = (await saveHotelDraft(payloadWithPreservedFields)) as HotelRecord | null;
      if (draft) {
        setHotelMeta({
          hotelId: draft.id,
          slug: draft.slug,
          originalSlug: draft.original_slug,
        });
      }
      lastSavedHashRef.current = payloadHash;
      beaconPayloadRef.current = null;
      pendingRef.current.payload = null;
      pendingRef.current.payloadHash = payloadHash;
      setLastSaveStatus(Date.now(), null);
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Erro ao salvar rascunho";
      setLastSaveStatus(Date.now(), errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [setHotelMeta, setLastSaveStatus]);

  // Flush pending saves immediately - can be awaited before navigation
  const flushPending = useCallback(async (): Promise<OnboardingAutosaveResult> => {
    // Cancel any pending timers
    if (pendingRef.current.timerId) {
      window.clearTimeout(pendingRef.current.timerId);
      pendingRef.current.timerId = null;
    }
    if (pendingRef.current.idleId && "cancelIdleCallback" in window) {
      window.cancelIdleCallback(pendingRef.current.idleId);
      pendingRef.current.idleId = null;
    }

    // Build fresh payload
    const payload = buildPayload();
    if (!payload) {
      return { success: true }; // Nothing to save
    }

    const payloadHash = JSON.stringify(payload);
    if (payloadHash === lastSavedHashRef.current) {
      return { success: true }; // Already saved
    }

    return executeSave(payload, payloadHash);
  }, [buildPayload, executeSave]);

  // Scheduled autosave effect
  useEffect(() => {
    const payload = buildPayload();
    if (!payload) return;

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

    const runScheduledSave = async () => {
      const currentPayload = pendingRef.current.payload;
      const currentHash = pendingRef.current.payloadHash;
      pendingRef.current.timerId = null;
      pendingRef.current.idleId = null;

      if (!currentPayload || !currentHash) return;

      await executeSave(currentPayload, currentHash);
    };

    let cleanupTimerId: number | null = null;
    let cleanupIdleId: number | null = null;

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
        runScheduledSave();
      }, { timeout: 4000 });
      cleanupIdleId = pendingRef.current.idleId;
    } else {
      pendingRef.current.timerId = window.setTimeout(() => {
        runScheduledSave();
      }, 2000);
      cleanupTimerId = pendingRef.current.timerId;
    }

    return () => {
      if (cleanupTimerId) {
        window.clearTimeout(cleanupTimerId);
      }
      if (cleanupIdleId && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(cleanupIdleId);
      }
    };
  }, [buildPayload, executeSave]);

  // Beacon fallback on page hide
  useEffect(() => {
    if (typeof window === "undefined") return;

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

  return { flushPending };
}
