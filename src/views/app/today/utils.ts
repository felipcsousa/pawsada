import { eachDayOfInterval, format, formatDistanceToNowStrict, parseISO, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";
import type { ActivityItem } from "../dashboard/ActivityFeed";
import type { HotelActivityEvent } from "@/lib/supabase/reservations";
import type { WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
function formatWeekdayLabel(date: Date) {
  return WEEKDAY_LABELS[date.getDay()];
}

export type WeeklyOccupancyPoint = {
  date: string;
  name: string;
  ocupacao: number;
  total: number;
};

export function buildWeeklyOccupancyChartData(params: {
  wings: WingAvailabilityPayload[];
  startIso: string;
  endIso: string;
}) {
  const { wings, startIso, endIso } = params;
  const start = parseISO(startIso);
  const end = parseISO(endIso);
  if (end < start) return [];

  const days = eachDayOfInterval({ start, end });

  // PERF: Pre-compute availability lookup to reduce complexity from O(Days * Wings * AvailabilityDays) to O(Days * Wings + Wings * AvailabilityDays)
  const availabilityMap = new Map<string, Map<string, NonNullable<WingAvailabilityPayload["availability"]>[number]>>();
  for (const wing of wings) {
    if (wing.capacity_control === false || !wing.availability?.length) continue;
    const wingMap = new Map<string, NonNullable<WingAvailabilityPayload["availability"]>[number]>();
    for (const item of wing.availability) {
      wingMap.set(item.date, item);
    }
    availabilityMap.set(wing.id, wingMap);
  }

  return days.map((date) => {
    const iso = format(date, "yyyy-MM-dd");
    const { ocupacao, total } = wings.reduce(
      (acc, wing) => {
        // Skip simplified wings (no capacity tracking)
        if (wing.capacity_control === false) return acc;

        const wingMap = availabilityMap.get(wing.id);
        if (!wingMap) return acc;

        const day = wingMap.get(iso);
        if (!day) return acc;

        acc.ocupacao += day.hardReservedPets;
        if (day.status !== "blocked") {
          acc.total += wing.max_pets ?? 0;
        }
        return acc;
      },
      { ocupacao: 0, total: 0 },
    );

    return {
      date: iso,
      name: formatWeekdayLabel(date),
      ocupacao,
      total,
    } satisfies WeeklyOccupancyPoint;
  });
}

const STATUS_ACTIVITY_TYPE: Partial<Record<ReservationStatus, ActivityItem["type"]>> = {
  confirmed: "success",
  owner_contacted: "message",
  pending_owner_confirmation: "info",
  declined: "warning",
  cancelled: "warning",
};

function formatRelativeTime(iso: string, now: Date) {
  const distance = formatDistanceToNowStrict(parseISO(iso), {
    locale: ptBR,
    addSuffix: false,
  });
  return `Há ${distance}`;
}

function formatReservationSummary(reservation?: ReservationRecord | null) {
  if (!reservation) return "Reserva atualizada";
  const pets = `${reservation.pet_count} pet${reservation.pet_count > 1 ? "s" : ""}`;
  const checkIn = format(parseISO(reservation.check_in_date), "dd/MM");
  const checkOut = format(parseISO(reservation.check_out_date), "dd/MM");
  return `${reservation.tutor_name} · ${pets} · ${checkIn}-${checkOut}`;
}

function mapEventToActivity(event: HotelActivityEvent, now: Date): ActivityItem & { timestamp: string } {
  const statusType = STATUS_ACTIVITY_TYPE[event.status] ?? "info";
  const title = event.note
    ? event.note.split("\n")[0]
    : `${formatReservationSummary(event.reservation)} (${event.status.replace(/_/g, " ")})`;
  const description = event.note ? formatReservationSummary(event.reservation) : undefined;

  return {
    id: event.id,
    type: statusType,
    title,
    description,
    time: formatRelativeTime(event.created_at, now),
    timestamp: event.created_at,
  };
}

function mapReservationToActivity(reservation: ReservationRecord, now: Date): ActivityItem & { timestamp: string } {
  return {
    id: `${reservation.id}-new`,
    type: STATUS_ACTIVITY_TYPE[reservation.status] ?? "info",
    title: `Novo pedido · ${reservation.tutor_name}`,
    description: formatReservationSummary(reservation),
    time: formatRelativeTime(reservation.created_at, now),
    timestamp: reservation.created_at,
  };
}

export function buildActivityFeedItems(params: {
  events: HotelActivityEvent[];
  reservations: ReservationRecord[];
  now?: Date;
  windowDays?: number;
  limit?: number;
}) {
  const { events, reservations, now = new Date(), windowDays = 2, limit = 8 } = params;
  const cutoff = subDays(now, windowDays);
  const items: Array<ActivityItem & { timestamp: string }> = [];

  events.forEach((event) => {
    items.push(mapEventToActivity(event, now));
  });

  // PERF: Replace O(N*M) events.some lookup with O(N+M) Set check
  const trackedReservationIds = new Set(events.map((e) => e.reservation_id).filter(Boolean));

  reservations.forEach((reservation) => {
    const createdAt = parseISO(reservation.created_at);
    if (createdAt < cutoff) return;
    if (trackedReservationIds.has(reservation.id)) return;
    items.push(mapReservationToActivity(reservation, now));
  });

  return items
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
    .slice(0, limit)
    .map(({ timestamp: _timestamp, ...item }) => item);
}

export function getWeekRangeForToday(reference = new Date()) {
  const end = new Date(reference);
  const start = subDays(reference, 6);
  return {
    startIso: format(start, "yyyy-MM-dd"),
    endIso: format(end, "yyyy-MM-dd"),
  };
}

export function getActivitySinceIso(daysBack = 7, reference = new Date()) {
  return format(subDays(reference, daysBack), "yyyy-MM-dd'T'00:00:00xxx");
}
