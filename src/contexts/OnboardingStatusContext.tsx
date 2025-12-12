"use client";

import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { fetchHotelByOwner, type HotelRecord } from "@/lib/supabase/hotels";
import { useAuth } from "@/hooks/useAuth";

type OnboardingStatusContextValue = {
  loading: boolean;
  hotel: HotelRecord | null;
  hasPublishedHotel: boolean;
  hasDraft: boolean;
  requiresOnboarding: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export const OnboardingStatusContext = createContext<OnboardingStatusContextValue | undefined>(undefined);

export function OnboardingStatusProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [hotel, setHotel] = useState<HotelRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!user) {
      setHotel(null);
      setError(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const record = await fetchHotelByOwner(user.id);
      setHotel(record ?? null);
    } catch (err) {
      setHotel(null);
      setError(err instanceof Error ? err.message : "Não foi possível carregar o status do hotel.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const value = useMemo<OnboardingStatusContextValue>(() => {
    const hasPublishedHotel = Boolean(hotel?.is_published);
    const hasDraft = Boolean(hotel && !hotel.is_published);
    return {
      loading,
      hotel,
      hasDraft,
      hasPublishedHotel,
      requiresOnboarding: !hasPublishedHotel,
      error,
      refetch: loadStatus,
    };
  }, [error, hotel, loadStatus, loading]);

  return (
    <OnboardingStatusContext.Provider value={value}>{children}</OnboardingStatusContext.Provider>
  );
}
