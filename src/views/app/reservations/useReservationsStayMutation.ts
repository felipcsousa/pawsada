import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  batchUpdateStays,
  invalidateReservationQueries,
  reservationsStayTargets,
  type ReservationRecord,
} from "@/domains/reservations";
import type { PendingStayAction, SignaturePayload } from "./types";

type StayMutationUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsStayMutationParams = {
  user: StayMutationUser;
  hotel: { id?: string; capacity_alert_threshold?: number } | null | undefined;
  startIso: string;
  endIso: string;
  availabilityStartIso: string;
  availabilityEndIso: string;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
};

export function useReservationsStayMutation({
  user,
  hotel,
  startIso,
  endIso,
  availabilityStartIso,
  availabilityEndIso,
  setSelectedReservation,
  setPendingStayAction,
}: UseReservationsStayMutationParams) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const stayMutation = useMutation({
    mutationFn: async (payload: {
      reservations: ReservationRecord[];
      action: "check_in" | "check_out" | "no_show" | "revert_no_show";
      timestampIso: string;
      checkOutDate?: string;
      finalTotalAmount?: number | null;
      note?: string | null;
      signature?: SignaturePayload | null;
    }) => {
      const actorId = user?.id ?? null;

      if (payload.action === "check_out" && payload.checkOutDate) {
        const { validateCheckoutExtensionAction } = await import(
          "@/../app/(app)/(protected)/reservations/actions"
        );

        for (const reservation of payload.reservations) {
          if (
            reservation.wing_id &&
            payload.checkOutDate > reservation.check_out_date
          ) {
            const validation = await validateCheckoutExtensionAction({
              reservationId: reservation.id,
              wingId: reservation.wing_id,
              hotelId: reservation.hotel_id,
              currentCheckInDate: reservation.check_in_date,
              currentCheckOutDate: reservation.check_out_date,
              newCheckOutDate: payload.checkOutDate,
              petCount: reservation.pet_count,
              tutorId: reservation.tutor_id,
            });

            if (!validation.valid) {
              throw new Error(validation.message);
            }
          }
        }
      }

      return batchUpdateStays(
        payload.reservations.map((reservation) => ({
          id: reservation.id,
          stayStatus:
            payload.action === "check_in"
              ? "checked_in"
              : payload.action === "check_out"
                ? "checked_out"
                : payload.action === "no_show"
                  ? "no_show"
                  : "not_arrived",
          actualCheckInAt: payload.action === "check_in" ? payload.timestampIso : undefined,
          actualCheckOutAt: payload.action === "check_out" ? payload.timestampIso : undefined,
          checkedInBy: payload.action === "check_in" ? actorId : undefined,
          checkedOutBy: payload.action === "check_out" ? actorId : undefined,
          checkInNote: payload.action === "check_in" ? payload.note ?? null : undefined,
          checkOutNote: payload.action === "check_out" ? payload.note ?? null : undefined,
          noShowNote:
            payload.action === "no_show"
              ? payload.note ?? null
              : payload.action === "revert_no_show"
                ? null
                : undefined,
          checkOutDate:
            payload.action === "check_out"
              ? payload.checkOutDate ?? reservation.check_out_date
              : undefined,
          finalTotalAmount: payload.action === "check_out" ? payload.finalTotalAmount : undefined,
          checkInSignatureStatus: payload.action === "check_in"
            ? payload.signature ? "collected" : "skipped"
            : undefined,
        })),
      );
    },
    onSuccess: (updatedReservations) => {
      toast({ title: "Estadia atualizada", description: "Check-in/check-out registrado com sucesso." });
      invalidateReservationQueries(queryClient, reservationsStayTargets({
        hotelId: hotel?.id,
        startIso,
        endIso,
        availabilityStart: availabilityStartIso,
        availabilityEnd: availabilityEndIso,
        updatedReservationIds: updatedReservations.map((r) => r?.id),
      }));
      setSelectedReservation((current) => {
        if (!current) return current;
        const updated = updatedReservations.find((item) => item?.id === current.id);
        return updated ? { ...current, ...updated } : current;
      });
    },
    onError: (error) => {
      let title = "Não foi possível atualizar";
      let description = "Tente novamente em instantes.";

      if (error instanceof Error) {
        if (error.message.includes("Transição inválida")) {
          title = "Ação não disponível";
          if (error.message.includes("Check-out realizado") && error.message.includes("Aguardando chegada")) {
            description = "Este hóspede ainda não fez check-in. Faça o check-in primeiro.";
          } else if (error.message.includes("Não compareceu") && error.message.includes("Hospedado")) {
            description = "Este hóspede já fez check-in. Use 'check-out' para finalizar a estadia.";
          } else if (error.message.includes("Hospedado") && error.message.includes("Check-out realizado")) {
            description = "Esta estadia já foi encerrada e não pode ser reaberta.";
          } else {
            description = error.message;
          }
        } else {
          description = error.message;
        }
      }

      toast({
        title,
        description,
        variant: "destructive",
        duration: 6000,
      });
    },
    onSettled: () => {
      setPendingStayAction(null);
    },
  });

  return { stayMutation };
}
