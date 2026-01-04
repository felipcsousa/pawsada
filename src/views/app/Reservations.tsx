"use client";

import { useMemo, useState } from "react";
import { addDays, differenceInCalendarDays, parseISO, subDays } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import { fetchWingsByHotel, type WingWithRelations } from "@/lib/supabase/wings";
import {
  fetchReservations,
  updateReservationStay,
  updateReservationStatus,
  type ReservationRecord,
  type ReservationStatus,
} from "@/lib/supabase/reservations";
import { formatDisplayDate } from "./reservations/utils";
import {
  RESERVATION_FILTERS
} from "./reservations/constants";
import {
  ReservationFilterKey,
  ReservationListItem,
  PendingAction,
  PendingStayAction,
  ReservationAction,
} from "./reservations/types";
import { ReservationKpiSection } from "./reservations/ReservationKpiSection";
import { ReservationFilterSection } from "./reservations/ReservationFilterSection";
import { ReservationListSection } from "./reservations/ReservationListSection";
import { ReservationDetailsDrawer } from "./reservations/ReservationDetailsDrawer";
import { StatusChangeDialog } from "./reservations/StatusChangeDialog";
import { StayActionDialog } from "./reservations/StayActionDialog";
import { NewReservationDrawer } from "@/views/app/today/NewReservationDrawer";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";
import { buildWingCalendar } from "@/lib/capacity/capacityEngine";

const DEFAULT_RANGE_DAYS = 60;

export default function ReservationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ReservationFilterKey>("all");
  const [selectedReservation, setSelectedReservation] = useState<ReservationRecord | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isNewReservationOpen, setIsNewReservationOpen] = useState(false);

  const today = useMemo(() => new Date(), []);
  const startIso = useMemo(
    () => subDays(today, 7).toISOString().slice(0, 10),
    [today],
  );
  const endIso = useMemo(
    () => addDays(today, DEFAULT_RANGE_DAYS).toISOString().slice(0, 10),
    [today],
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

  const wingMap = useMemo(() => {
    const map = new Map<string, WingWithRelations>();
    wings.forEach((wing) => map.set(wing.id, wing));
    return map;
  }, [wings]);

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length) return [];
    return wings.map((wing) => ({
      ...wing,
      availability: buildWingCalendar({
        wing,
        reservations,
        blockedPeriods: wing.blocked_periods ?? [],
        startDate: startIso,
        endDate: endIso,
        alertThreshold: hotel?.capacity_alert_threshold ?? 80,
      }),
    }));
  }, [wings, reservations, startIso, endIso, hotel?.capacity_alert_threshold]);

  const filterDefinition = RESERVATION_FILTERS.find((filter) => filter.key === statusFilter) ?? RESERVATION_FILTERS[0];

  const filteredReservations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    let filtered = !filterDefinition.statuses.length
      ? reservations
      : reservations.filter((reservation) => filterDefinition.statuses.includes(reservation.status));

    if (normalizedSearch) {
      filtered = filtered.filter((reservation) => {
        const tutorMatch = reservation.tutor_name.toLowerCase().includes(normalizedSearch);
        const petDetails = Array.isArray(reservation.pet_details)
          ? (reservation.pet_details as { name?: string | null }[])
          : [];
        const petMatch = petDetails.some((detail) =>
          (detail?.name ?? "").toLowerCase().includes(normalizedSearch),
        );
        return tutorMatch || petMatch;
      });
    }

    return filtered;
  }, [reservations, filterDefinition, searchTerm]);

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
    const upcomingCheckins = reservations.filter((reservation) => {
      if (reservation.status !== "confirmed" || (reservation.stay_status ?? "not_arrived") !== "not_arrived") {
        return false;
      }
      const daysUntil = differenceInCalendarDays(parseISO(reservation.check_in_date), today);
      return daysUntil >= 0 && daysUntil <= 3;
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
      toast({ title: "Status atualizado", description: "Pedido atualizado com sucesso." });
      queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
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
      action: "check_in" | "check_out" | "no_show";
      timestampIso: string;
      checkOutDate?: string;
      finalTotalAmount?: number | null;
      note?: string | null;
    }) => {
      const actorId = user?.id ?? null;

      // LOOP-05: Validate checkout extensions before processing
      if (payload.action === "check_out" && payload.checkOutDate) {
        const { validateCheckoutExtension } = await import(
          "@/lib/reservations/checkoutValidation"
        );

        for (const reservation of payload.reservations) {
          if (
            reservation.wing_id &&
            payload.checkOutDate > reservation.check_out_date
          ) {
            const validation = await validateCheckoutExtension({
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
          if (payload.action === "no_show") {
            await updateReservationStatus({
              id: reservation.id,
              status: "cancelled",
              note: payload.note ?? undefined,
              actorId,
              actorName: user?.user_metadata?.full_name ?? user?.email ?? null,
              actorEmail: user?.email ?? null,
            });
          }

          const updated = await updateReservationStay({
            id: reservation.id,
            stayStatus:
              payload.action === "check_in"
                ? "checked_in"
                : payload.action === "check_out"
                  ? "checked_out"
                  : "no_show",
            actualCheckInAt: payload.action === "check_in" ? payload.timestampIso : undefined,
            actualCheckOutAt: payload.action === "check_out" ? payload.timestampIso : undefined,
            checkedInBy: payload.action === "check_in" ? actorId : undefined,
            checkedOutBy: payload.action === "check_out" ? actorId : undefined,
            checkInNote: payload.action === "check_in" ? payload.note ?? null : undefined,
            checkOutNote: payload.action === "check_out" ? payload.note ?? null : undefined,
            noShowNote: payload.action === "no_show" ? payload.note ?? null : undefined,
            checkOutDate:
              payload.action === "check_out"
                ? payload.checkOutDate ?? reservation.check_out_date
                : undefined,
            finalTotalAmount: payload.action === "check_out" ? payload.finalTotalAmount : undefined,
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
          title = "⚠️ Ação não disponível";
          // Parse the error to provide helpful guidance
          if (error.message.includes("checked_out") && error.message.includes("not_arrived")) {
            description = "Este hóspede ainda não fez check-in. Faça o check-in primeiro.";
          } else if (error.message.includes("no_show") && error.message.includes("checked_in")) {
            description = "Este hóspede já fez check-in. Use 'check-out' para finalizar a estadia.";
          } else if (error.message.includes("checked_in") && error.message.includes("checked_out")) {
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

  const handleActionSelection = (reservation: ReservationRecord, action: ReservationAction) => {
    setPendingAction({ reservation, action });
  };

  const handleStayActionSelection = (reservation: ReservationRecord, action: PendingStayAction["action"]) => {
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
  };

  const handleOpenReservationDetails = (reservation: ReservationRecord) => {
    setSelectedReservation(reservation);
  };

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
    });
  };

  const isLoading = loadingHotel || loadingReservations;

  const handleReservationCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations", hotel?.id, startIso, endIso] });
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-24 pt-6 md:pb-10 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-ink-500 text-xs font-medium uppercase tracking-wider">
          <ClipboardList className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
          Pipeline de pedidos
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-ink-900 tracking-tight">Reservas</h1>
            <p className="text-sm text-ink-500 mt-0.5">Gestão centralizada de pedidos e ocupação.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-xs font-semibold text-ink-400 md:block bg-ink-50 px-3 py-1.5 rounded-full border border-ink-100 italic">
              Janela {formatDisplayDate(startIso)} – {formatDisplayDate(endIso)}
            </div>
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
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-e3 md:hidden z-10"
        size="icon"
        onClick={() => setIsNewReservationOpen(true)}
      >
        <Plus className="h-6 w-6" />
      </Button>

      <ReservationDetailsDrawer
        reservation={selectedReservation}
        wing={selectedReservation?.wing_id ? wingMap.get(selectedReservation.wing_id) : undefined}
        onClose={() => setSelectedReservation(null)}
        onActionSelect={handleActionSelection}
        onStayActionSelect={handleStayActionSelection}
        isUpdating={statusMutation.isPending}
        isStayUpdating={stayMutation.isPending}
      />

      <StatusChangeDialog
        pendingAction={pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmStatusChange}
        isSubmitting={statusMutation.isPending}
      />

      <StayActionDialog
        pendingAction={pendingStayAction}
        onClose={() => setPendingStayAction(null)}
        onConfirm={handleConfirmStayChange}
        isSubmitting={stayMutation.isPending}
      />

      <NewReservationDrawer
        open={isNewReservationOpen}
        onOpenChange={setIsNewReservationOpen}
        hotel={hotel ?? null}
        wings={wingsWithAvailability}
        availabilityStart={startIso}
        availabilityEnd={endIso}
        onCreated={() => {
          handleReservationCreated();
          setIsNewReservationOpen(false);
        }}
      />
    </main>
  );
}
