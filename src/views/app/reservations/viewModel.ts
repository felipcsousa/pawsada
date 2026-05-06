import { useMemo } from "react";
import { addDays, format } from "date-fns";
import type { ReservationRecord } from "@/domains/reservations";
import { RESERVATION_FILTERS } from "./constants";
import type { ReservationFilterKey, ReservationListItem, ReservationStats } from "./types";

// ─── Pure helpers (exported for testing) ──────────────────────────────────

export function buildSearchIndex(
  reservations: ReservationRecord[],
): Map<string, string> {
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
}

export function filterReservations(
  reservations: ReservationRecord[],
  statuses: ReservationStatus[],
  searchTerm: string,
  searchIndex: Map<string, string>,
): ReservationRecord[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();
  let filtered = !statuses.length
    ? reservations
    : reservations.filter((reservation) => statuses.includes(reservation.status));

  if (normalizedSearch) {
    filtered = filtered.filter((reservation) => {
      const searchString = searchIndex.get(reservation.id);
      return searchString?.includes(normalizedSearch) ?? false;
    });
  }

  return filtered;
}

type ReservationStatus = ReservationRecord["status"];

export function buildReservationItems(
  filteredReservations: ReservationRecord[],
): ReservationListItem[] {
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
}

export function buildFilterCounts(
  reservations: ReservationRecord[],
): Record<ReservationFilterKey, number> {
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
}

export function buildStats(
  reservations: ReservationRecord[],
  filterCounts: Record<ReservationFilterKey, number>,
  today: Date,
): ReservationStats {
  const targetDates = new Set<string>();
  for (let i = 0; i <= 3; i++) {
    targetDates.add(format(addDays(today, i), "yyyy-MM-dd"));
  }

  // ⚡ Bolt Optimization: Use .reduce() instead of .filter().length to count occurrences in a single pass.
  // Impact: Prevents O(N) intermediate array allocation and garbage collection overhead.
  const upcomingCheckins = reservations.reduce((count, reservation) => {
    if (reservation.status !== "confirmed" || (reservation.stay_status ?? "not_arrived") !== "not_arrived") {
      return count;
    }
    if (targetDates.has(reservation.check_in_date.substring(0, 10))) {
      return count + 1;
    }
    return count;
  }, 0);

  return {
    pending: filterCounts.pending,
    contacted: filterCounts.contacted,
    confirmed: filterCounts.confirmed,
    upcomingCheckins,
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────

type UseReservationsViewModelParams = {
  reservations: ReservationRecord[];
  statusFilter: ReservationFilterKey;
  searchTerm: string;
  today: Date;
};

export function useReservationsViewModel({
  reservations,
  statusFilter,
  searchTerm,
  today,
}: UseReservationsViewModelParams) {
  const filterDefinition = RESERVATION_FILTERS.find((filter) => filter.key === statusFilter) ?? RESERVATION_FILTERS[0];

  const searchIndex = useMemo(
    () => buildSearchIndex(reservations),
    [reservations],
  );

  const filteredReservations = useMemo(
    () => filterReservations(reservations, filterDefinition.statuses, searchTerm, searchIndex),
    [reservations, filterDefinition, searchTerm, searchIndex],
  );

  const reservationItems = useMemo<ReservationListItem[]>(
    () => buildReservationItems(filteredReservations),
    [filteredReservations],
  );

  const filterCounts = useMemo(
    () => buildFilterCounts(reservations),
    [reservations],
  );

  const stats = useMemo(
    () => buildStats(reservations, filterCounts, today),
    [reservations, filterCounts, today],
  );

  return {
    filterDefinition,
    filteredReservations,
    reservationItems,
    filterCounts,
    stats,
  };
}
