"use client";

import { createContext, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchHotelByOwner, hotelKeys, type HotelRecord } from "@/domains/hotels";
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
  const userId = user?.id;

  const {
    data: hotel = null,
    error: queryError,
    isFetching,
    isLoading,
    refetch: refetchHotel,
  } = useQuery<HotelRecord | null, Error>({
    queryKey: hotelKeys.byOwner(userId),
    queryFn: () => {
      if (!userId) return null;
      return fetchHotelByOwner(userId);
    },
    enabled: Boolean(userId),
  });

  const refetch = useCallback(async () => {
    if (!userId) {
      return;
    }

    await refetchHotel();
  }, [refetchHotel, userId]);

  const value = useMemo<OnboardingStatusContextValue>(() => {
    const hasPublishedHotel = Boolean(hotel?.is_published);
    const hasDraft = Boolean(hotel && !hotel.is_published);
    const { tasks, allTasksDone } = getOnboardingTasksProgress(hotel);
    const readyToPublish = !hasPublishedHotel && allTasksDone;
    const loading = Boolean(userId) && isLoading;
    const error = queryError ? queryError.message : null;

    return {
      loading,
      isRefreshing: Boolean(userId) && isFetching && !isLoading,
      hotel,
      hasDraft,
      hasPublishedHotel,
      tasks,
      allTasksCompleted: allTasksDone,
      readyToPublish,
      requiresOnboarding: !hasPublishedHotel && !allTasksDone && !error,
      error,
      refetch,
    };
  }, [hotel, isFetching, isLoading, queryError, refetch, userId]);

  return (
    <OnboardingStatusContext.Provider value={value}>{children}</OnboardingStatusContext.Provider>
  );
}
