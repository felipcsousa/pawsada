"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { fetchHotelByOwner, type HotelRecord } from "@/lib/supabase/hotels";
import { useAuth } from "@/hooks/useAuth";
import { getOnboardingTasksProgress, type OnboardingTask } from "@/lib/utils/onboardingMappers";

type OnboardingStatusContextValue = {
  loading: boolean;
  isRefreshing: boolean;
  hotel: HotelRecord | null;
  hasPublishedHotel: boolean;
  hasDraft: boolean;
  tasks: OnboardingTask[];
  allTasksCompleted: boolean;
  readyToPublish: boolean;
  requiresOnboarding: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

export const OnboardingStatusContext = createContext<OnboardingStatusContextValue | undefined>(undefined);

export function OnboardingStatusProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [hotel, setHotel] = useState<HotelRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const loadStatus = useCallback(async () => {
    if (!user) {
      setHotel(null);
      setError(null);
      setLoading(false);
      setIsRefreshing(false);
      hasLoadedOnceRef.current = true;
      return;
    }

    try {
      if (!hasLoadedOnceRef.current) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      const record = await fetchHotelByOwner(user.id);
      setHotel(record ?? null);
    } catch (err) {
      setHotel(null);
      setError(err instanceof Error ? err.message : "Não foi possível carregar o status do hotel.");
    } finally {
      hasLoadedOnceRef.current = true;
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const value = useMemo<OnboardingStatusContextValue>(() => {
    const hasPublishedHotel = Boolean(hotel?.is_published);
    const hasDraft = Boolean(hotel && !hotel.is_published);
    const { tasks, allTasksDone } = getOnboardingTasksProgress(hotel);
    const readyToPublish = !hasPublishedHotel && allTasksDone;
    return {
      loading,
      isRefreshing,
      hotel,
      hasDraft,
      hasPublishedHotel,
      tasks,
      allTasksCompleted: allTasksDone,
      readyToPublish,
      requiresOnboarding: !hasPublishedHotel && !allTasksDone && !error,
      error,
      refetch: loadStatus,
    };
  }, [error, hotel, isRefreshing, loadStatus, loading]);

  return (
    <OnboardingStatusContext.Provider value={value}>{children}</OnboardingStatusContext.Provider>
  );
}
