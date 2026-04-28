'use server';

import { createSupabaseServerClient } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Database, Tables, TablesInsert, TablesUpdate, Json } from "@/integrations/supabase/types";
import { calculateStayQuote, wingSupportsRequest } from "@/lib/capacity/capacityEngine";
import {
  assertWingAvailability,
  fetchWingReservations,
  isRangeBlocked,
} from "@/lib/reservations/reservationValidation";
import { validateCheckoutExtension as coreValidateCheckoutExtension } from "@/lib/reservations/checkoutValidation";
import type { ReservationPetDetail } from "@/lib/supabase/reservations";
import { ensurePetsForTutor, getPetRecordByDescriptor } from "@/lib/supabase/pets";
import { requireAuth } from "@/lib/actions/commonActionUtils";
import type { MessageTemplateId } from "@/lib/messages/templates";



/**
 * Server action wrapper for validateCheckoutExtension.
 * Used by client components that need to validate checkout date extensions.
 */
export async function validateCheckoutExtensionAction(params: {
  reservationId: string;
  wingId: string;
  hotelId: string;
  currentCheckInDate: string;
  currentCheckOutDate: string;
  newCheckOutDate: string;
  petCount: number;
  tutorId: string | null;
}) {
  const { user, serverClient } = await requireAuth(
    "É preciso estar autenticado para validar extensões de checkout.",
  );

  const reservation = await fetchReservation(params.reservationId);
  await assertHotelOwner(reservation.hotel_id, user.id);

  if (reservation.hotel_id !== params.hotelId) {
    throw new Error("HotelId informado não corresponde à reserva.");
  }

  return coreValidateCheckoutExtension({
    ...params,
    hotelId: reservation.hotel_id,
    client: serverClient,
  });
}

type ReservationSnapshot = Pick<
  Tables<"hotel_reservations">,
  | "id"
  | "hotel_id"
  | "wing_id"
  | "check_in_date"
  | "check_out_date"
  | "pet_count"
  | "pet_details"
  | "tutor_id"
  | "status"
  | "stay_status"
  | "total_amount"
>;

type WingSnapshot = Tables<"hotel_wings"> & {
  special_rates: Tables<"hotel_wing_special_rates">[];
  pricing_tiers: Tables<"hotel_wing_pricing_tiers">[];
  blocked_periods: Tables<"hotel_wing_blocked_periods">[];
};

type UpdateReservationWingParams = {
  reservationId: string;
  newWingId: string;
  recalculatePrice: boolean;
  note?: string | null;
};

type UpdateReservationDatesParams = {
  reservationId: string;
  newCheckInDate: string;
  newCheckOutDate: string;
  newCheckInWindowStart?: string | null;
  recalculatePrice: boolean;
  priceAdjustmentReason?: string | null;
};

type UpdateReservationPetsParams = {
  reservationId: string;
  petCount: number;
  petDetails: Array<{
    name: string;
    species: Database["public"]["Enums"]["pet_species"];
    notes?: string | null;
  }>;
  absentPetCount?: number | null;
  note?: string | null;
};

function parsePetDetails(raw: unknown) {
  return Array.isArray(raw) ? (raw as ReservationPetDetail[]) : [];
}

function assertReservationEditable(reservation: ReservationSnapshot) {
  if (["cancelled", "declined"].includes(reservation.status)) {
    throw new Error("Reservas canceladas ou recusadas não podem ser alteradas.");
  }
  if (reservation.stay_status === "checked_out") {
    throw new Error("Reserva já finalizada. Altere apenas reservas em andamento.");
  }
}

async function fetchReservation(reservationId: string) {
  const { data, error } = await supabaseServiceRole
    .from("hotel_reservations")
    .select(
      "id, hotel_id, wing_id, check_in_date, check_out_date, pet_count, pet_details, tutor_id, status, stay_status, total_amount",
    )
    .eq("id", reservationId)
    .maybeSingle<ReservationSnapshot>();

  if (error) throw error;
  if (!data) {
    throw new Error("Reserva não encontrada.");
  }
  return data;
}

async function fetchWing(wingId: string, hotelId: string) {
  const { data, error } = await supabaseServiceRole
    .from("hotel_wings")
    .select(
      "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)",
    )
    .eq("id", wingId)
    .eq("hotel_id", hotelId)
    .maybeSingle<WingSnapshot>();

  if (error) throw error;
  if (!data) {
    throw new Error("Ala não encontrada.");
  }
  if (!data.is_active) {
    throw new Error("Esta ala está inativa.");
  }
  return data;
}

async function assertHotelOwner(hotelId: string, ownerId: string) {
  const { data: hotel, error } = await supabaseServiceRole
    .from("hotels")
    .select("id, owner_id")
    .eq("id", hotelId)
    .maybeSingle<Pick<Tables<"hotels">, "id" | "owner_id">>();

  if (error) throw error;
  if (!hotel) throw new Error("Hotel não encontrado.");
  if (hotel.owner_id !== ownerId) {
    throw new Error("Você não tem permissão para alterar esta reserva.");
  }
}

async function insertReservationEvent(params: {
  reservationId: string;
  hotelId: string;
  status: Database["public"]["Enums"]["reservation_status"];
  eventType: string;
  note?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  changesJson?: Json | null;
}) {
  const payload: TablesInsert<"hotel_reservation_events"> = {
    reservation_id: params.reservationId,
    hotel_id: params.hotelId,
    status: params.status,
    event_type: params.eventType,
    note: params.note ?? null,
    actor_id: params.actorId ?? null,
    actor_name: params.actorName ?? null,
    actor_email: params.actorEmail ?? null,
    changes_json: params.changesJson ?? null,
  };

  const { error } = await supabaseServiceRole.from("hotel_reservation_events").insert(payload);

  if (error) throw error;
}

export async function logReservationMessageSent(params: {
  reservationId: string;
  templateId: MessageTemplateId;
  message: string;
}) {
  const { user } = await requireAuth("É preciso estar autenticado para registrar mensagens.");
  const reservation = await fetchReservation(params.reservationId);
  await assertHotelOwner(reservation.hotel_id, user.id);

  await insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: reservation.status,
    eventType: "whatsapp_message_sent",
    note: params.message,
    changesJson: { templateId: params.templateId },
    actorId: user.id,
    actorName: (user.user_metadata?.full_name as string | undefined) ?? null,
    actorEmail: user.email ?? null,
  });
}

async function replaceReservationPets(params: {
  reservationId: string;
  hotelId: string;
  pets: Array<{
    petId: string;
    name: string;
    species: Database["public"]["Enums"]["pet_species"];
    notes?: string | null;
  }>;
}) {
  const { error: deleteError } = await supabaseServiceRole
    .from("hotel_reservation_pets")
    .delete()
    .eq("reservation_id", params.reservationId);

  if (deleteError) throw deleteError;

  if (!params.pets.length) return;

  const payload = params.pets.map((pet) => ({
    reservation_id: params.reservationId,
    hotel_id: params.hotelId,
    pet_id: pet.petId,
    pet_name_snapshot: pet.name,
    pet_species_snapshot: pet.species,
    notes: pet.notes ?? null,
  }));

  const { error: insertError } = await supabaseServiceRole
    .from("hotel_reservation_pets")
    .insert(payload);

  if (insertError) throw insertError;
}

export async function updateReservationWing(params: UpdateReservationWingParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");

  const reservation = await fetchReservation(params.reservationId);
  await assertHotelOwner(reservation.hotel_id, user.id);
  assertReservationEditable(reservation);

  const wing = await fetchWing(params.newWingId, reservation.hotel_id);
  if (reservation.wing_id === wing.id) {
    throw new Error("Selecione uma ala diferente para atualizar a reserva.");
  }
  const petDetails = parsePetDetails(reservation.pet_details);
  const species = petDetails
    .map((pet) => pet.species)
    .filter((value): value is Database["public"]["Enums"]["pet_species"] => Boolean(value));

  if (species.length && !wingSupportsRequest({ wing, species, petCount: reservation.pet_count })) {
    throw new Error("A ala selecionada não suporta a espécie ou quantidade informada.");
  }

  if (isRangeBlocked(wing, reservation.check_in_date, reservation.check_out_date)) {
    throw new Error("A ala selecionada está bloqueada para este período.");
  }

  const existing = await fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: reservation.check_in_date, end: reservation.check_out_date },
    client: supabaseServiceRole,
  });

  await assertWingAvailability({
    reservations: existing.filter((item) => item.id !== reservation.id),
    wing,
    checkInDate: reservation.check_in_date,
    checkOutDate: reservation.check_out_date,
    petCount: reservation.pet_count,
    tutorId: reservation.tutor_id ?? "",
  });

  const updates: TablesUpdate<"hotel_reservations"> = {
    wing_id: wing.id,
    updated_at: new Date().toISOString(),
  };

  if (params.recalculatePrice) {
    const quote = calculateStayQuote({
      wing,
      petCount: reservation.pet_count,
      checkInDate: reservation.check_in_date,
      checkOutDate: reservation.check_out_date,
      pricingTiers: wing.pricing_tiers,
      specialRates: wing.special_rates,
    });

    if (!quote) {
      throw new Error("Não foi possível recalcular o valor da reserva.");
    }

    updates.total_amount = quote.totalAmount;
    updates.nightly_rate = quote.nightlyAverage;
  }

  const { data: updated, error: updateError } = await supabaseServiceRole
    .from("hotel_reservations")
    .update(updates)
    .eq("id", reservation.id)
    .select("*")
    .maybeSingle();

  if (updateError) throw updateError;
  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  const { data: oldWing } = reservation.wing_id
    ? await supabaseServiceRole
      .from("hotel_wings")
      .select("name")
      .eq("id", reservation.wing_id)
      .maybeSingle()
    : { data: null };

  const baseNote = `Ala alterada${oldWing?.name ? ` de ${oldWing.name}` : ""} para ${wing.name}.`;
  const note = [baseNote, params.recalculatePrice ? "Valor recalculado." : null, params.note?.trim() || null]
    .filter(Boolean)
    .join(" ");

  await insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "wing_changed",
    note: note || null,
    actorId: user.id,
    actorName: user.user_metadata?.full_name ?? null,
    actorEmail: user.email ?? null,
  });

  return updated as Tables<"hotel_reservations">;
}

export async function updateReservationDates(params: UpdateReservationDatesParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");

  if (params.newCheckOutDate <= params.newCheckInDate) {
    throw new Error("A data de saída precisa ser posterior à data de entrada.");
  }

  const reservation = await fetchReservation(params.reservationId);
  await assertHotelOwner(reservation.hotel_id, user.id);
  assertReservationEditable(reservation);

  if (!reservation.wing_id) {
    throw new Error("Esta reserva não possui ala definida.");
  }

  const wing = await fetchWing(reservation.wing_id, reservation.hotel_id);

  if (isRangeBlocked(wing, params.newCheckInDate, params.newCheckOutDate)) {
    throw new Error("A ala está bloqueada para este novo período.");
  }

  const existing = await fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: params.newCheckInDate, end: params.newCheckOutDate },
    client: supabaseServiceRole,
  });

  await assertWingAvailability({
    reservations: existing.filter((item) => item.id !== reservation.id),
    wing,
    checkInDate: params.newCheckInDate,
    checkOutDate: params.newCheckOutDate,
    petCount: reservation.pet_count,
    tutorId: reservation.tutor_id ?? "",
  });

  const updates: TablesUpdate<"hotel_reservations"> = {
    check_in_date: params.newCheckInDate,
    check_out_date: params.newCheckOutDate,
    check_in_window_start: params.newCheckInWindowStart ?? null,
    updated_at: new Date().toISOString(),
  };

  let quote: ReturnType<typeof calculateStayQuote> | null = null;
  if (params.recalculatePrice) {
    quote = calculateStayQuote({
      wing,
      petCount: reservation.pet_count,
      checkInDate: params.newCheckInDate,
      checkOutDate: params.newCheckOutDate,
      pricingTiers: wing.pricing_tiers,
      specialRates: wing.special_rates,
    });

    if (!quote) {
      throw new Error("Não foi possível recalcular o valor da reserva.");
    }

    if (
      quote.totalAmount !== null &&
      reservation.total_amount !== null &&
      Math.abs(quote.totalAmount - reservation.total_amount) > 0.01 &&
      !params.priceAdjustmentReason?.trim()
    ) {
      throw new Error("Informe o motivo do ajuste de valor.");
    }

    updates.total_amount = quote.totalAmount;
    updates.nightly_rate = quote.nightlyAverage;
    updates.price_adjustment_reason = params.priceAdjustmentReason?.trim() || null;
  }

  const { data: updated, error: updateError } = await supabaseServiceRole
    .from("hotel_reservations")
    .update(updates)
    .eq("id", reservation.id)
    .select("*")
    .maybeSingle();

  if (updateError) throw updateError;
  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  const noteSegments = [
    `Datas alteradas de ${reservation.check_in_date} – ${reservation.check_out_date} para ${params.newCheckInDate} – ${params.newCheckOutDate}.`,
    params.recalculatePrice ? "Valor recalculado." : null,
  ].filter(Boolean);

  await insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "dates_changed",
    note: noteSegments.join(" "),
    actorId: user.id,
    actorName: user.user_metadata?.full_name ?? null,
    actorEmail: user.email ?? null,
  });

  return updated as Tables<"hotel_reservations">;
}

export async function updateReservationPets(params: UpdateReservationPetsParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");

  if (params.petCount <= 0) {
    throw new Error("Informe ao menos um pet.");
  }

  if (params.petDetails.length !== params.petCount) {
    throw new Error("A quantidade de pets não confere com os detalhes informados.");
  }

  const absentCount = Math.max(0, params.absentPetCount ?? 0);
  if (absentCount > params.petCount) {
    throw new Error("Pets não comparecidos não pode exceder o total informado.");
  }

  const reservation = await fetchReservation(params.reservationId);
  await assertHotelOwner(reservation.hotel_id, user.id);
  assertReservationEditable(reservation);

  if (!reservation.wing_id) {
    throw new Error("Esta reserva não possui ala definida.");
  }

  if (!reservation.tutor_id) {
    throw new Error("Não foi possível localizar o tutor desta reserva.");
  }

  const wing = await fetchWing(reservation.wing_id, reservation.hotel_id);
  const speciesList = params.petDetails.map((pet) => pet.species);

  if (!wingSupportsRequest({ wing, species: speciesList, petCount: params.petCount })) {
    throw new Error("A ala selecionada não suporta a espécie ou quantidade informada.");
  }

  const existing = await fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: reservation.check_in_date, end: reservation.check_out_date },
    client: supabaseServiceRole,
  });

  await assertWingAvailability({
    reservations: existing.filter((item) => item.id !== reservation.id),
    wing,
    checkInDate: reservation.check_in_date,
    checkOutDate: reservation.check_out_date,
    petCount: params.petCount,
    tutorId: reservation.tutor_id,
  });

  const petRecords = await ensurePetsForTutor({
    hotelId: reservation.hotel_id,
    tutorId: reservation.tutor_id,
    pets: params.petDetails.map((pet) => ({
      name: pet.name,
      species: pet.species,
      notes: pet.notes ?? null,
    })),
    client: supabaseServiceRole,
  });

  const detailsWithIds = params.petDetails.map((pet) => {
    const record = getPetRecordByDescriptor(petRecords, { name: pet.name, species: pet.species });
    if (!record) {
      throw new Error(`Não foi possível associar o pet ${pet.name}.`);
    }
    return {
      name: pet.name,
      species: pet.species,
      notes: pet.notes ?? null,
      petId: record.id,
    };
  });

  const { data: updated, error: updateError } = await supabaseServiceRole
    .from("hotel_reservations")
    .update({
      pet_count: params.petCount,
      pet_details: detailsWithIds,
      absent_pet_count: absentCount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reservation.id)
    .select("*")
    .maybeSingle();

  if (updateError) throw updateError;
  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  await replaceReservationPets({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    pets: detailsWithIds,
  });

  const noteSegments = [
    `Pets atualizados: ${reservation.pet_count} → ${params.petCount}.`,
    absentCount > 0 ? `${absentCount} pet(s) não compareceu(aram).` : null,
    params.note?.trim() || null,
  ].filter(Boolean);

  await insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "pets_updated",
    note: noteSegments.join(" "),
    actorId: user.id,
    actorName: user.user_metadata?.full_name ?? null,
    actorEmail: user.email ?? null,
  });

  return updated as Tables<"hotel_reservations">;
}
