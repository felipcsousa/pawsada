import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  batchUpdateStays,
  invalidateReservationQueries,
  reservationKeys,
  reservationsCreateTargets,
  reservationsFullTargets,
  reservationsStayTargets,
  type ReservationRecord,
  type ReservationStatus,
} from "@/domains/reservations";
import type { PendingAction, PendingStayAction, SignaturePayload } from "./types";

type ReservationsPageUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string | null;
  };
} | null | undefined;

type UseReservationsScreenMutationsParams = {
  user: ReservationsPageUser;
  hotel: { id?: string; capacity_alert_threshold?: number } | null | undefined;
  startIso: string;
  endIso: string;
  availabilityStartIso: string;
  availabilityEndIso: string;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingAction: React.Dispatch<React.SetStateAction<PendingAction | null>>;
  setPendingStayAction: React.Dispatch<React.SetStateAction<PendingStayAction | null>>;
  setPendingWingUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingDatesUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingPetsUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
};

export function useReservationsScreenMutations({
  user,
  hotel,
  startIso,
  endIso,
  availabilityStartIso,
  availabilityEndIso,
  setSelectedReservation,
  setPendingAction,
  setPendingStayAction,
  setPendingWingUpdate,
  setPendingDatesUpdate,
  setPendingPetsUpdate,
}: UseReservationsScreenMutationsParams) {
  const { toast } = useToast();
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
      toast({ title: "Status atualizado", description: "Reserva atualizada com sucesso." });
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
    },
    onError: (error) => {
      toast({
        title: "Não foi possível atualizar",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setPendingAction(null);
    },
  });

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

  const wingMutation = useMutation({
    mutationFn: async (payload: { reservationId: string; newWingId: string; recalculatePrice: boolean; note?: string | null }) => {
      const { updateReservationWing } = await import("@/../app/(app)/(protected)/reservations/actions");
      return updateReservationWing(payload);
    },
    onSuccess: (updated) => {
      toast({ title: "Ala atualizada", description: "A reserva foi movida com sucesso." });
      invalidateReservationQueries(queryClient, reservationsFullTargets({
        hotelId: hotel?.id,
        startIso,
        endIso,
        availabilityStart: availabilityStartIso,
        availabilityEnd: availabilityEndIso,
        reservationId: updated.id,
      }));
      setSelectedReservation((current) => (current?.id === updated.id ? { ...current, ...updated } : current));
    },
    onError: (error) => {
      toast({
        title: "Não foi possível atualizar a ala",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setPendingWingUpdate(null);
    },
  });

  const datesMutation = useMutation({
    mutationFn: async (payload: {
      reservationId: string;
      newCheckInDate: string;
      newCheckOutDate: string;
      newCheckInWindowStart?: string | null;
      recalculatePrice: boolean;
      priceAdjustmentReason?: string | null;
    }) => {
      const { updateReservationDates } = await import("@/../app/(app)/(protected)/reservations/actions");
      return updateReservationDates(payload);
    },
    onSuccess: (updated) => {
      toast({ title: "Datas atualizadas", description: "O período da reserva foi ajustado." });
      invalidateReservationQueries(queryClient, reservationsFullTargets({
        hotelId: hotel?.id,
        startIso,
        endIso,
        availabilityStart: availabilityStartIso,
        availabilityEnd: availabilityEndIso,
        reservationId: updated.id,
      }));
      setSelectedReservation((current) => (current?.id === updated.id ? { ...current, ...updated } : current));
    },
    onError: (error) => {
      toast({
        title: "Não foi possível atualizar as datas",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setPendingDatesUpdate(null);
    },
  });

  const petsMutation = useMutation({
    mutationFn: async (payload: {
      reservationId: string;
      petCount: number;
      petDetails: Array<{ name: string; species: "dog" | "cat"; notes?: string | null }>;
      absentPetCount?: number | null;
      note?: string | null;
    }) => {
      const { updateReservationPets } = await import("@/../app/(app)/(protected)/reservations/actions");
      return updateReservationPets(payload);
    },
    onSuccess: (updated) => {
      toast({ title: "Pets atualizados", description: "Dados dos pets salvos com sucesso." });
      invalidateReservationQueries(queryClient, reservationsFullTargets({
        hotelId: hotel?.id,
        startIso,
        endIso,
        availabilityStart: availabilityStartIso,
        availabilityEnd: availabilityEndIso,
        reservationId: updated.id,
      }));
      setSelectedReservation((current) => (current?.id === updated.id ? { ...current, ...updated } : current));
    },
    onError: (error) => {
      toast({
        title: "Não foi possível atualizar os pets",
        description: error instanceof Error ? error.message : "Tente novamente em instantes.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setPendingPetsUpdate(null);
    },
  });

  const handleReservationCreated = () => {
    invalidateReservationQueries(queryClient, reservationsCreateTargets({
      hotelId: hotel?.id,
      startIso,
      endIso,
      availabilityStart: availabilityStartIso,
      availabilityEnd: availabilityEndIso,
    }));
  };

  return {
    statusMutation,
    stayMutation,
    wingMutation,
    datesMutation,
    petsMutation,
    handleReservationCreated,
  };
}
