import { useMemo, type Dispatch, type SetStateAction } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import { fetchWingsByHotel, wingKeys } from "@/domains/wings";
import {
  buildAvailabilityPayloads,
  createCapacityContext,
  fetchHotelActivity,
  fetchReservations,
  getAvailabilityWindow,
  invalidateReservationQueries,
  reservationKeys,
  todayBaseTargets,
  todayStayTargets,
  type ReservationRecord,
  type WingAvailabilityPayload,
  updateReservationStay,
} from "@/domains/reservations";
import { Analytics } from "@/domains/platform/analytics";
import type { PendingStayAction, SignaturePayload } from "../reservations/types";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayPageDataParams = {
  user: TodayPageUser;
  weekStartIso: string;
  activitySinceIso: string;
  setPendingStayAction: Dispatch<SetStateAction<PendingStayAction | null>>;
};

export function useTodayPageData({
  user,
  weekStartIso,
  activitySinceIso,
  setPendingStayAction,
}: UseTodayPageDataParams) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;
  const reservationRangeStartIso = useMemo(
    () => (weekStartIso < availabilityStartIso ? weekStartIso : availabilityStartIso),
    [weekStartIso, availabilityStartIso],
  );

  const capacityContext = useMemo(
    () => createCapacityContext(reservationRangeStartIso, availabilityEndIso),
    [reservationRangeStartIso, availabilityEndIso],
  );

  const { data: hotelRecord } = useQuery({
    queryKey: hotelKeys.byOwner(user?.id),
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [], isLoading: loadingWings } = useQuery({
    queryKey: wingKeys.activeByHotel(hotelRecord?.id),
    queryFn: () => fetchWingsByHotel(hotelRecord!.id, undefined, { onlyActive: true }),
    enabled: Boolean(hotelRecord?.id),
  });

  const { data: reservations = [], isLoading: loadingReservations } = useQuery({
    queryKey: reservationKeys.todayReservations(hotelRecord?.id, reservationRangeStartIso, availabilityEndIso),
    queryFn: () =>
      fetchReservations({
        hotelId: hotelRecord!.id,
        startDate: reservationRangeStartIso,
        endDate: availabilityEndIso,
        statuses: ["pending_owner_confirmation", "owner_contacted", "confirmed"],
      }),
    enabled: Boolean(hotelRecord?.id),
  });

  const {
    data: activityEvents = [],
    isLoading: loadingActivity,
    error: activityError,
  } = useQuery({
    queryKey: reservationKeys.todayActivity(hotelRecord?.id, activitySinceIso),
    queryFn: () =>
      fetchHotelActivity({
        hotelId: hotelRecord!.id,
        sinceIso: activitySinceIso,
        limit: 30,
      }),
    enabled: Boolean(hotelRecord?.id),
  });

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length) return [];
    return buildAvailabilityPayloads({
      wings,
      reservations,
      startDate: reservationRangeStartIso,
      endDate: availabilityEndIso,
      alertThreshold: hotelRecord?.capacity_alert_threshold ?? 80,
      context: capacityContext,
    });
  }, [
    wings,
    reservations,
    reservationRangeStartIso,
    availabilityEndIso,
    hotelRecord?.capacity_alert_threshold,
    capacityContext,
  ]);

  const handleBookingCreated = () => {
    invalidateReservationQueries(queryClient, todayBaseTargets({
      hotelId: hotelRecord?.id,
      reservationRangeStart: reservationRangeStartIso,
      reservationRangeEnd: availabilityEndIso,
      activitySince: activitySinceIso,
    }));
  };

  const stayMutation = useMutation({
    mutationFn: async (payload: {
      reservations: ReservationRecord[];
      timestampIso: string;
      note?: string | null;
      signature?: SignaturePayload | null;
    }) => {
      const actorId = user?.id ?? null;
      const updates: ReservationRecord[] = [];
      const errors: { reservationId: string; error: string }[] = [];

      for (const reservation of payload.reservations) {
        try {
          const updated = await updateReservationStay({
            id: reservation.id,
            stayStatus: "checked_in",
            actualCheckInAt: payload.timestampIso,
            checkedInBy: actorId,
            checkInNote: payload.note ?? null,
            checkInSignatureStatus: payload.signature ? "collected" : "skipped",
          });

          if (updated) {
            updates.push(updated);
          }
        } catch (err) {
          errors.push({
            reservationId: reservation.id,
            error: err instanceof Error ? err.message : "Erro desconhecido",
          });
          break;
        }
      }

      if (errors.length > 0) {
        const succeeded = updates.length;
        const failed = errors.length;
        throw new Error(
          `${succeeded} reserva(s) atualizada(s). ${failed} falhou: ${errors[0].error}`
        );
      }

      return updates;
    },
    onSuccess: (updatedReservations) => {
      toast({ title: "Check-in registrado", description: "Chegada confirmada com sucesso." });
      Analytics.track("quick_checkin_completed", { reservation_count: updatedReservations.length });
      invalidateReservationQueries(queryClient, todayStayTargets({
        hotelId: hotelRecord?.id,
        reservationRangeStart: reservationRangeStartIso,
        reservationRangeEnd: availabilityEndIso,
        activitySince: activitySinceIso,
        updatedReservationIds: updatedReservations.map((r) => r?.id),
      }));
    },
    onError: (error) => {
      toast({
        title: "Nao foi possivel registrar",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
      Analytics.track("quick_checkin_failed");
      invalidateReservationQueries(queryClient, todayBaseTargets({
        hotelId: hotelRecord?.id,
        reservationRangeStart: reservationRangeStartIso,
        reservationRangeEnd: availabilityEndIso,
        activitySince: activitySinceIso,
      }));
    },
    onSettled: () => {
      setPendingStayAction(null);
    },
  });

  return {
    hotelRecord,
    wings,
    reservations,
    loadingWings,
    loadingReservations,
    activityEvents,
    loadingActivity,
    activityError,
    availabilityStartIso,
    availabilityEndIso,
    reservationRangeStartIso,
    wingsWithAvailability,
    handleBookingCreated,
    stayMutation,
  };
}
