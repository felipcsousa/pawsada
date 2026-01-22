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
    check_in_time: hotel?.check_in_time ?? "a combinar",
    check_out_time: hotel?.check_out_time ?? "a combinar",
    total_amount: formatCurrencyBRL(reservation.total_amount),
    wing_name: wing?.name ?? "a definir",
  };
}
