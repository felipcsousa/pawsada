import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  invalidateReservationQueries,
  reservationsFullTargets,
  reservationsCreateTargets,
  type ReservationRecord,
} from "@/domains/reservations";

type EditSurfaceUser = {
  id: string;
} | null | undefined;

type UseReservationsEditSurfaceMutationsParams = {
  user: EditSurfaceUser;
  hotel: { id?: string; capacity_alert_threshold?: number } | null | undefined;
  startIso: string;
  endIso: string;
  availabilityStartIso: string;
  availabilityEndIso: string;
  setSelectedReservation: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingWingUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingDatesUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
  setPendingPetsUpdate: React.Dispatch<React.SetStateAction<ReservationRecord | null>>;
};

export function useReservationsEditSurfaceMutations({
  hotel,
  startIso,
  endIso,
  availabilityStartIso,
  availabilityEndIso,
  setSelectedReservation,
  setPendingWingUpdate,
  setPendingDatesUpdate,
  setPendingPetsUpdate,
}: UseReservationsEditSurfaceMutationsParams) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
    wingMutation,
    datesMutation,
    petsMutation,
    handleReservationCreated,
  };
}
