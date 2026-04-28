"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { addDays, format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useReservationWindow } from "@/hooks/useReservationWindow";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/domains/hotels";
import { fetchWingsByHotel, type WingWithRelations } from "@/domains/wings";
import {
  fetchReservations,
  updateReservationStay,
  updateReservationStatus,
  type ReservationRecord,
  type ReservationStatus,
} from "@/domains/reservations";
import { getAvailabilityWindow } from "@/domains/reservations";
import {
  RESERVATION_FILTERS
} from "../reservations/constants";
import {
  ReservationFilterKey,
  ReservationListItem,
  PendingAction,
  PendingStayAction,
  ReservationAction,
  SignaturePayload,
} from "../reservations/types";
import { ReservationKpiSection } from "../reservations/ReservationKpiSection";
import { ReservationFilterSection } from "../reservations/ReservationFilterSection";
import { ReservationListSection } from "../reservations/ReservationListSection";
import { ReservationWindowSelector } from "../reservations/ReservationWindowSelector";
import type { WingAvailabilityPayload } from "@/domains/reservations";
import { buildWingCalendar, createCapacityContext } from "@/domains/reservations";

const NewReservationDrawer = dynamic(() =>
  import("@/views/app/today/NewReservationDrawer").then((mod) => mod.NewReservationDrawer)
);

const ReservationDetailsDrawer = dynamic(() =>
  import("./ReservationDetailsDrawer").then((mod) => mod.ReservationDetailsDrawer)
);
const StatusChangeDialog = dynamic(() =>
  import("./StatusChangeDialog").then((mod) => mod.StatusChangeDialog)
);
const StayActionDialog = dynamic(() =>
  import("./StayActionDialog").then((mod) => mod.StayActionDialog)
);
const ReservationWingDialog = dynamic(() =>
  import("./ReservationWingDialog").then((mod) => mod.ReservationWingDialog)
);
const ReservationDatesDialog = dynamic(() =>
  import("./ReservationDatesDialog").then((mod) => mod.ReservationDatesDialog)
);
const ReservationPetsDialog = dynamic(() =>
  import("./ReservationPetsDialog").then((mod) => mod.ReservationPetsDialog)
);

export default function ReservationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ReservationFilterKey>("all");
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);
  const [pendingWingUpdate, setPendingWingUpdate] = useState<ReservationRecord | null>(null);
  const [pendingDatesUpdate, setPendingDatesUpdate] = useState<ReservationRecord | null>(null);
  const [pendingPetsUpdate, setPendingPetsUpdate] = useState<ReservationRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isNewReservationOpen, setIsNewReservationOpen] = useState(false);
  const [hasNewReservationOpened, setHasNewReservationOpened] = useState(false);

  const [hasDetailsOpened, setHasDetailsOpened] = useState(false);
  const [hasStatusDialogOpened, setHasStatusDialogOpened] = useState(false);
  const [hasStayActionOpened, setHasStayActionOpened] = useState(false);
  const [hasWingUpdateOpened, setHasWingUpdateOpened] = useState(false);
  const [hasDatesUpdateOpened, setHasDatesUpdateOpened] = useState(false);
  const [hasPetsUpdateOpened, setHasPetsUpdateOpened] = useState(false);

  useEffect(() => {
    if (isNewReservationOpen && !hasNewReservationOpened) setHasNewReservationOpened(true);
    if (selectedReservation && !hasDetailsOpened) setHasDetailsOpened(true);
    if (pendingAction && !hasStatusDialogOpened) setHasStatusDialogOpened(true);
    if (pendingStayAction && !hasStayActionOpened) setHasStayActionOpened(true);
    if (pendingWingUpdate && !hasWingUpdateOpened) setHasWingUpdateOpened(true);
    if (pendingDatesUpdate && !hasDatesUpdateOpened) setHasDatesUpdateOpened(true);
    if (pendingPetsUpdate && !hasPetsUpdateOpened) setHasPetsUpdateOpened(true);
  }, [
    isNewReservationOpen,
    hasNewReservationOpened,
    selectedReservation,
    hasDetailsOpened,
    pendingAction,
    hasStatusDialogOpened,
    pendingStayAction,
    hasStayActionOpened,
    pendingWingUpdate,
    hasWingUpdateOpened,
    pendingDatesUpdate,
    hasDatesUpdateOpened,
    pendingPetsUpdate,
    hasPetsUpdateOpened,
  ]);

  const today = useMemo(() => new Date(), []);
  const { startIso, endIso, setWindow } = useReservationWindow({ userId: user?.id });
  const availabilityWindow = useMemo(() => getAvailabilityWindow(), []);
  const availabilityStartIso = availabilityWindow.startIso;
  const availabilityEndIso = availabilityWindow.endIso;

  const capacityContext = useMemo(
    () => createCapacityContext(availabilityStartIso, availabilityEndIso),
    [availabilityStartIso, availabilityEndIso],
  );

  const { data: hotel, isLoading: loadingHotel } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [] } = useQuery({
    queryKey: ["hotel:wings", hotel?.id],
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  const {
    data: reservations = [],
    isLoading: loadingReservations,
  } = useQuery({
    queryKey: ["hotel:reservations", hotel?.id, startIso, endIso],
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: startIso,
        endDate: endIso,
      }),
    enabled: Boolean(hotel?.id),
  });

  const shouldFetchAvailability = isNewReservationOpen || hasNewReservationOpened;

  const {
    data: availabilityReservations = [],
    isLoading: loadingAvailability,
  } = useQuery({
    queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
      }),
    enabled: Boolean(hotel?.id) && shouldFetchAvailability,
  });

  const wingMap = useMemo(() => {
    const map = new Map<string, WingWithRelations>();
    wings.forEach((wing) => map.set(wing.id, wing));
    return map;
  }, [wings]);

  const reservationsByWing = useMemo(() => {
    const map = new Map<string, ReservationRecord[]>();
    availabilityReservations.forEach((r) => {
      if (!r.wing_id) return;
      const list = map.get(r.wing_id) ?? [];
      list.push(r);
      map.set(r.wing_id, list);
    });
    return map;
  }, [availabilityReservations]);

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length || !shouldFetchAvailability) return [];
    return wings.map((wing) => ({
      ...wing,
      availability: buildWingCalendar({
        wing,
        reservations: reservationsByWing.get(wing.id) ?? [],
        blockedPeriods: wing.blocked_periods ?? [],
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
        alertThreshold: hotel?.capacity_alert_threshold ?? 80,
        context: capacityContext,
      }),
    }));
  }, [
    wings,
    reservationsByWing,
    availabilityStartIso,
    availabilityEndIso,
    hotel?.capacity_alert_threshold,
    capacityContext,
    shouldFetchAvailability,
  ]);

  const filterDefinition = RESERVATION_FILTERS.find((filter) => filter.key === statusFilter) ?? RESERVATION_FILTERS[0];

  // Optimize: Pre-calculate search strings to avoid expensive operations during filtering
  const searchIndex = useMemo(() => {
    const index = new Map<string, string>();
    reservations.forEach((reservation) => {
      const parts = [reservation.tutor_name];
      if (Array.isArray(reservation.pet_details)) {
        const details = reservation.pet_details as { name?: string | null }[];
        details.forEach((d) => {
          if (d?.name) parts.push(d.name);
        });
      }
      index.set(reservation.id, parts.join(" ").toLowerCase());
    });
    return index;
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    let filtered = !filterDefinition.statuses.length
      ? reservations
      : reservations.filter((reservation) => filterDefinition.statuses.includes(reservation.status));

    if (normalizedSearch) {
      filtered = filtered.filter((reservation) => {
        const searchString = searchIndex.get(reservation.id);
        return searchString?.includes(normalizedSearch) ?? false;
      });
    }

    return filtered;
  }, [reservations, filterDefinition, searchTerm, searchIndex]);

  const reservationItems = useMemo<ReservationListItem[]>(() => {
    if (!filteredReservations.length) return [];

    const grouped = filteredReservations.reduce<Map<string, ReservationRecord[]>>((map, reservation) => {
      if (!reservation.allocation_group_id) return map;
      const group = map.get(reservation.allocation_group_id) ?? [];
      group.push(reservation);
      map.set(reservation.allocation_group_id, group);
      return map;
    }, new Map());

    grouped.forEach((group) => {
      group.sort((a, b) => a.check_in_date.localeCompare(b.check_in_date));
    });

    const processedGroups = new Set<string>();
    return filteredReservations.reduce<ReservationListItem[]>((items, reservation) => {
      const groupId = reservation.allocation_group_id;
      if (groupId) {
        const members = grouped.get(groupId) ?? [];
        if (members.length > 1) {
          if (processedGroups.has(groupId)) {
            return items;
          }
          processedGroups.add(groupId);
          items.push({ type: "group", groupId, reservations: members });
          return items;
        }
      }
      items.push({ type: "single", reservation });
      return items;
    }, []);
  }, [filteredReservations]);

  const filterCounts = useMemo(() => {
    const counts: Record<ReservationFilterKey, number> = {
      pending: 0,
      contacted: 0,
      confirmed: 0,
      closed: 0,
      all: reservations.length,
    };

    reservations.forEach((reservation) => {
      switch (reservation.status) {
        case "pending_owner_confirmation":
          counts.pending += 1;
          break;
        case "owner_contacted":
          counts.contacted += 1;
          break;
        case "confirmed":
          counts.confirmed += 1;
          break;
        case "declined":
        case "cancelled":
          counts.closed += 1;
          break;
        default:
          break;
      }
    });

    counts.all = reservations.length;
    return counts;
  }, [reservations]);

  const stats = useMemo(() => {
    const targetDates = new Set<string>();
    for (let i = 0; i <= 3; i++) {
      targetDates.add(format(addDays(today, i), "yyyy-MM-dd"));
    }

    const upcomingCheckins = reservations.filter((reservation) => {
      if (reservation.status !== "confirmed" || (reservation.stay_status ?? "not_arrived") !== "not_arrived") {
        return false;
      }
      // Optimize: Use string comparison instead of date parsing
      return targetDates.has(reservation.check_in_date.substring(0, 10));
    }).length;

    return {
      pending: filterCounts.pending,
      contacted: filterCounts.contacted,
      confirmed: filterCounts.confirmed,
      upcomingCheckins,
    };
  }, [reservations, filterCounts, today]);

  const statusMutation = useMutation({
    mutationFn: ({ id, target, note }: { id: string; target: ReservationStatus; note?: string | null }) =>
      updateReservationStatus({
        id,
        status: target,
        note: note ?? undefined,
        actorId: user?.id ?? null,
        actorName: user?.user_metadata?.full_name ?? user?.email ?? null,
        actorEmail: user?.email ?? null,
      }),
    onSuccess: (_, variables) => {
      toast({ title: "Status atualizado", description: "Reserva atualizada com sucesso." });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({
        queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
      });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      queryClient.invalidateQueries({ queryKey: ["reservation:events", variables.id] });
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

      // LOOP-05: Validate checkout extensions before processing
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

      // LOOP-04: Process sequentially to prevent partial state on batch errors
      // If any update fails, we stop and report which succeeded/failed
      const updates: ReservationRecord[] = [];
      const errors: { reservationId: string; error: string }[] = [];

      for (const reservation of payload.reservations) {
        try {
          // No-show now only updates stay_status, keeping status as confirmed
          // This distinguishes no-shows from actual cancellations

          const stayStatus =
            payload.action === "check_in"
              ? "checked_in"
              : payload.action === "check_out"
                ? "checked_out"
                : payload.action === "no_show"
                  ? "no_show"
                  : "not_arrived";

          const updated = await updateReservationStay({
            id: reservation.id,
            stayStatus,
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
          });

          if (updated) {
            updates.push(updated);
          }
        } catch (err) {
          errors.push({
            reservationId: reservation.id,
            error: err instanceof Error ? err.message : "Erro desconhecido",
          });
          // Stop on first error to prevent inconsistent state
          break;
        }
      }

      // If we had errors and some succeeded, provide detailed feedback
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
      toast({ title: "Estadia atualizada", description: "Check-in/check-out registrado com sucesso." });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({
        queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
      });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      updatedReservations.forEach((updated) => {
        if (updated?.id) {
          queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
        }
      });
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
        // State machine transition error detection
        if (error.message.includes("Transição inválida")) {
          title = "Ação não disponível";
          // Error messages use PT-BR labels from stayStatusMachine — match those, not enum names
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
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({
        queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
      });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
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
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({
        queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
      });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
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
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
      queryClient.invalidateQueries({
        queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
      });
      queryClient.invalidateQueries({ queryKey: ["today:reservations"] });
      queryClient.invalidateQueries({ queryKey: ["today:activity"] });
      queryClient.invalidateQueries({ queryKey: ["reservation:events", updated.id] });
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

  const handleActionSelection = useCallback((reservation: ReservationRecord, action: ReservationAction) => {
    setPendingAction({ reservation, action });
  }, []);

  const handleStayActionSelection = useCallback((reservation: ReservationRecord, action: PendingStayAction["action"]) => {
    const groupReservations = action === "check_in" && reservation.allocation_group_id
      ? reservations.filter(
        (item) =>
          item.allocation_group_id === reservation.allocation_group_id &&
          item.status === "confirmed" &&
          (item.stay_status ?? "not_arrived") === "not_arrived",
      )
      : [];
    setPendingStayAction({
      reservation,
      action,
      groupReservations: groupReservations.length > 1 ? groupReservations : undefined,
    });
  }, [reservations]);

  const handleOpenReservationDetails = useCallback((reservation: ReservationRecord) => {
    setSelectedReservation(reservation);
  }, []);

  const handleConfirmStatusChange = (note?: string | null) => {
    if (!pendingAction) return;
    statusMutation.mutate({
      id: pendingAction.reservation.id,
      target: pendingAction.action.target,
      note: note ?? undefined,
    });
  };

  const handleConfirmStayChange = (payload: {
    action: PendingStayAction["action"];
    timestampIso: string;
    checkOutDate?: string;
    finalTotalAmount?: number | null;
    note?: string | null;
    applyToGroup?: boolean;
    signature?: SignaturePayload | null;
  }) => {
    if (!pendingStayAction) return;
    const groupReservations = pendingStayAction.groupReservations ?? [];
    const targets =
      payload.applyToGroup && groupReservations.length > 1
        ? groupReservations
        : [pendingStayAction.reservation];

    stayMutation.mutate({
      reservations: targets,
      action: payload.action,
      timestampIso: payload.timestampIso,
      checkOutDate: payload.checkOutDate,
      finalTotalAmount: payload.finalTotalAmount,
      note: payload.note,
      signature: payload.signature,
    });
  };

  const isLoading = loadingHotel || loadingReservations;

  const handleReservationCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
    queryClient.invalidateQueries({
      queryKey: ["hotel:reservations-availability", hotel?.id, availabilityStartIso, availabilityEndIso],
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-24 pt-6 md:pb-10 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-ink-500 text-xs font-medium uppercase tracking-wider">
          <ClipboardList className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          Gestão de Reservas
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-ink-900 tracking-tight">Reservas</h1>
            <p className="text-sm text-ink-500 mt-0.5">Gestão centralizada de reservas e ocupação.</p>
          </div>
          <div className="flex items-center gap-3">
            <ReservationWindowSelector startIso={startIso} endIso={endIso} onSelectWindow={setWindow} />
            <Button className="hidden md:inline-flex" onClick={() => setIsNewReservationOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nova reserva
            </Button>
          </div>
        </div>
      </header>

      <ReservationKpiSection stats={stats} />

      <ReservationFilterSection
        currentFilter={statusFilter}
        onFilterChange={setStatusFilter}
        counts={filterCounts}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <ReservationListSection
        items={reservationItems}
        isLoading={isLoading}
        onOpenDetails={handleOpenReservationDetails}
        filterLabel={filterDefinition.label}
      />

      {/* FAB Mobile */}
      <Button
        className="fixed bottom-24 right-6 h-14 w-14 rounded-full shadow-e3 md:hidden z-30"
        size="icon"
        onClick={() => setIsNewReservationOpen(true)}
        aria-label="Nova reserva"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {(selectedReservation || hasDetailsOpened) && (
        <ReservationDetailsDrawer
          reservation={selectedReservation}
          wing={selectedReservation?.wing_id ? wingMap.get(selectedReservation.wing_id) : undefined}
          hotel={hotel ?? null}
          onClose={() => setSelectedReservation(null)}
          onActionSelect={handleActionSelection}
          onStayActionSelect={handleStayActionSelection}
          onEditWing={(reservation) => setPendingWingUpdate(reservation)}
          onEditDates={(reservation) => setPendingDatesUpdate(reservation)}
          onEditPets={(reservation) => setPendingPetsUpdate(reservation)}
          isUpdating={statusMutation.isPending}
          isStayUpdating={stayMutation.isPending}
          isEditingDetails={wingMutation.isPending || datesMutation.isPending || petsMutation.isPending}
        />
      )}

      {(pendingAction || hasStatusDialogOpened) && (
        <StatusChangeDialog
          pendingAction={pendingAction}
          onClose={() => setPendingAction(null)}
          onConfirm={handleConfirmStatusChange}
          isSubmitting={statusMutation.isPending}
        />
      )}

      {(pendingStayAction || hasStayActionOpened) && (
        <StayActionDialog
          pendingAction={pendingStayAction}
          onClose={() => setPendingStayAction(null)}
          onConfirm={handleConfirmStayChange}
          isSubmitting={stayMutation.isPending}
        />
      )}

      {(pendingWingUpdate || hasWingUpdateOpened) && (
        <ReservationWingDialog
          reservation={pendingWingUpdate}
          wings={wings}
          isSubmitting={wingMutation.isPending}
          onClose={() => setPendingWingUpdate(null)}
          onConfirm={(payload) => wingMutation.mutate(payload)}
        />
      )}

      {(pendingDatesUpdate || hasDatesUpdateOpened) && (
        <ReservationDatesDialog
          reservation={pendingDatesUpdate}
          wing={pendingDatesUpdate?.wing_id ? wingMap.get(pendingDatesUpdate.wing_id) : undefined}
          isSubmitting={datesMutation.isPending}
          onClose={() => setPendingDatesUpdate(null)}
          onConfirm={(payload) => datesMutation.mutate(payload)}
        />
      )}

      {(pendingPetsUpdate || hasPetsUpdateOpened) && (
        <ReservationPetsDialog
          reservation={pendingPetsUpdate}
          isSubmitting={petsMutation.isPending}
          onClose={() => setPendingPetsUpdate(null)}
          onConfirm={(payload) => petsMutation.mutate(payload)}
        />
      )}

      {(isNewReservationOpen || hasNewReservationOpened) && (
        <NewReservationDrawer
          open={isNewReservationOpen}
          onOpenChange={setIsNewReservationOpen}
          hotel={hotel ?? null}
          wings={wingsWithAvailability}
          availabilityStart={availabilityStartIso}
          availabilityEnd={availabilityEndIso}
          onCreated={() => {
            handleReservationCreated();
            setIsNewReservationOpen(false);
          }}
          isLoading={loadingAvailability}
        />
      )}
    </main>
  );
}
