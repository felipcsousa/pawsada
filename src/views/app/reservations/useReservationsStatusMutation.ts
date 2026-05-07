import { useMutation, useQueryClient } from "@tanstack/react-query";
import { showSuccess, showError } from "@/lib/feedback";
import {
  invalidateReservationQueries,
  reservationsFullTargets,
  type ReservationRecord,
  type ReservationStatus,
} from "@/domains/reservations";
import type { PendingAction } from "./types";

type StatusMutationUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsStatusMutationParams = {
  user: StatusMutationUser;
  hotel: { id?: string; capacity_alert_threshold?: number } | null | undefined;
  startIso: string;
  endIso: string;
  availabilityStartIso: string;
  availabilityEndIso: string;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingAction: React.Dispatch<React.SetStateAction<PendingAction | null>>;
};

export function useReservationsStatusMutation({
  user,
  hotel,
  startIso,
  endIso,
  availabilityStartIso,
  availabilityEndIso,
  setSelectedReservation,
  setPendingAction,
}: UseReservationsStatusMutationParams) {
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: ({ id, target, note }: { id: string; target: ReservationStatus; note?: string | null }) =>
      import("@/domains/reservations").then(({ updateReservationStatus }) =>
        updateReservationStatus({
          id,
          status: target,
          note: note ?? undefined,
          actorId: user?.id ?? null,
          actorName: user?.user_metadata?.full_name ?? user?.email ?? null,
          actorEmail: user?.email ?? null,
        }),
      ),
    onSuccess: (_, variables) => {
      showSuccess("Status atualizado", "Reserva atualizada com sucesso.");
      invalidateReservationQueries(queryClient, reservationsFullTargets({
        hotelId: hotel?.id,
        startIso,
        endIso,
        availabilityStart: availabilityStartIso,
        availabilityEnd: availabilityEndIso,
        reservationId: variables.id,
      }));
      setSelectedReservation((current) =>
        current && current.id === variables.id ? { ...current, status: variables.target } : current,
      );
      setPendingAction(null);
    },
    onError: (error) => {
      showError("Nao foi possivel atualizar", error, "Tente novamente em instantes.");
    },
  });

  return { statusMutation };
}
