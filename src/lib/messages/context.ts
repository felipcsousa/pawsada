import { differenceInCalendarDays, parseISO, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { HotelRecord } from "@/lib/supabase/hotels";
import type { WingWithRelations } from "@/lib/supabase/wings";

export type MessageContext = Record<string, string>;

type BuildMessageContextParams = {
  reservation: ReservationRecord;
  hotel?: HotelRecord | null;
  wing?: WingWithRelations | null;
};

function formatPetCount(count: number) {
  return `${count} pet${count === 1 ? "" : "s"}`;
}

function formatCurrencyBRL(value: number | null | undefined) {
  if (value === null || value === undefined) return "a combinar";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
}

function formatShortDate(isoDate: string) {
  return format(parseISO(isoDate), "dd/MM", { locale: ptBR });
}

/** Normalizes "HH:mm:ss" or "HH:mm" to "HH:mm". Returns null for empty/null. */
function normalizeToHHMM(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{2}:\d{2})(?::\d{2})?$/);
  return match ? match[1] : null;
}

/** Resolves check-in time: reservation-level takes precedence, then hotel fallback. */
function resolveCheckInTime(
  reservationWindowStart: string | null,
  hotelCheckInTime: string | null | undefined,
): string {
  return normalizeToHHMM(reservationWindowStart) ?? normalizeToHHMM(hotelCheckInTime) ?? "a combinar";
}

/** Resolves check-out time: reservation-level takes precedence, then hotel fallback. */
function resolveCheckOutTime(
  reservationWindowStart: string | null,
  hotelCheckOutTime: string | null | undefined,
): string {
  return normalizeToHHMM(reservationWindowStart) ?? normalizeToHHMM(hotelCheckOutTime) ?? "a combinar";
}

function getPetNames(reservation: ReservationRecord) {
  const details = Array.isArray(reservation.pet_details)
    ? (reservation.pet_details as Array<{ name?: string | null }>)
    : [];
  return details.map((pet) => pet.name?.trim()).filter((name): name is string => Boolean(name));
}

export function buildMessageContext({ reservation, hotel, wing }: BuildMessageContextParams): MessageContext {
  const nights = Math.max(1, differenceInCalendarDays(parseISO(reservation.check_out_date), parseISO(reservation.check_in_date)));
  const petNames = getPetNames(reservation);
  const petCountLabel = formatPetCount(reservation.pet_count);
  const petsSummary = petNames.length
    ? `${petCountLabel}: ${petNames.join(", ")}`
    : petCountLabel;

  return {
    tutor_name: reservation.tutor_name,
    hotel_name: hotel?.name ?? "Hotel",
    reservation_id_short: reservation.id.slice(0, 8),
    check_in_date: formatShortDate(reservation.check_in_date),
    check_out_date: formatShortDate(reservation.check_out_date),
    nights: String(nights),
    pet_count: petCountLabel,
    pets_summary: petsSummary,
    check_in_time: resolveCheckInTime(reservation.check_in_window_start, hotel?.check_in_time),
    check_out_time: resolveCheckOutTime(reservation.check_out_window_start, hotel?.check_out_time),
    total_amount: formatCurrencyBRL(reservation.total_amount),
    wing_name: wing?.name ?? "a definir",
  };
}
