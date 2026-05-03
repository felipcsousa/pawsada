import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  batchUpdateStays,
  invalidateReservationQueries,
  todayBaseTargets,
  todayStayTargets,
  type ReservationRecord,
} from "@/domains/reservations";
import { Analytics } from "@/domains/platform/analytics";
import type { PendingStayAction, SignaturePayload } from "../reservations/types";

type TodayPageUser = {
  id: string;
} | null | undefined;

type UseTodayScreenMutationsParams = {
  user: TodayPageUser;
  hotelRecord: { id?: string } | null | undefined;
  reservationRangeStartIso: string;
  availabilityEndIso: string;
  activitySinceIso: string;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
};

export function useTodayScreenMutations({
  user,
  hotelRecord,
  reservationRangeStartIso,
  availabilityEndIso,
  activitySinceIso,
  setPendingStayAction,
}: UseTodayScreenMutationsParams) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

      return batchUpdateStays(
        payload.reservations.map((reservation) => ({
          id: reservation.id,
          stayStatus: "checked_in" as const,
          actualCheckInAt: payload.timestampIso,
          checkedInBy: actorId,
          checkInNote: payload.note ?? null,
          checkInSignatureStatus: payload.signature ? "collected" as const : "skipped" as const,
        })),
      );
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
    handleBookingCreated,
    stayMutation,
  };
}
