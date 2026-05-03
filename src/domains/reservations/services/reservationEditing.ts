import "server-only";

import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Database, Json, Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { calculateStayQuote, wingSupportsRequest } from "@/domains/reservations/services/capacityEngine";
import {
  assertWingAvailability,
  fetchWingReservations,
  isRangeBlocked,
} from "@/domains/reservations/services/reservationValidation";
import type { ReservationPetDetail } from "@/domains/reservations/repositories/reservations";
import type { MessageTemplateId } from "@/domains/reservations/messaging/templates";
import { ensurePetsForTutor, getPetRecordByDescriptor } from "@/domains/clients/repositories/pets";

export type ReservationSnapshot = Pick<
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

export type ReservationEditingActor = {
  id: string;
  name?: string | null;
  email?: string | null;
};

export type ReservationEditingContext = {
  ownerId: string;
  actor: ReservationEditingActor;
};

export type UpdateReservationWingParams = {
  reservationId: string;
  newWingId: string;
  recalculatePrice: boolean;
  note?: string | null;
};

export type UpdateReservationDatesParams = {
  reservationId: string;
  newCheckInDate: string;
  newCheckOutDate: string;
  newCheckInWindowStart?: string | null;
  recalculatePrice: boolean;
  priceAdjustmentReason?: string | null;
};

export type UpdateReservationPetsParams = {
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

type InsertReservationEventParams = {
  reservationId: string;
  hotelId: string;
  status: Database["public"]["Enums"]["reservation_status"];
  eventType: string;
  note?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  changesJson?: Json | null;
};

type ReplaceReservationPetsParams = {
  reservationId: string;
  hotelId: string;
  pets: Array<{
    petId: string;
    name: string;
    species: Database["public"]["Enums"]["pet_species"];
    notes?: string | null;
  }>;
};

export type ReservationEditingDeps = {
  fetchReservation: typeof fetchReservation;
  assertHotelOwner: typeof assertHotelOwner;
  fetchWing: typeof fetchWing;
  wingSupportsRequest: typeof wingSupportsRequest;
  isRangeBlocked: typeof isRangeBlocked;
  fetchWingReservations: typeof fetchWingReservations;
  assertWingAvailability: typeof assertWingAvailability;
  calculateStayQuote: typeof calculateStayQuote;
  updateReservation: (id: string, updates: TablesUpdate<"hotel_reservations">) => Promise<Tables<"hotel_reservations"> | null>;
  fetchWingName: (wingId: string) => Promise<string | null>;
  insertReservationEvent: (params: InsertReservationEventParams) => Promise<void>;
  ensurePetsForTutor: typeof ensurePetsForTutor;
  getPetRecordByDescriptor: typeof getPetRecordByDescriptor;
  replaceReservationPets: (params: ReplaceReservationPetsParams) => Promise<void>;
};

function parsePetDetails(raw: unknown) {
  return Array.isArray(raw) ? (raw as ReservationPetDetail[]) : [];
}

export function assertReservationEditable(reservation: ReservationSnapshot) {
  if (["cancelled", "declined"].includes(reservation.status)) {
    throw new Error("Reservas canceladas ou recusadas não podem ser alteradas.");
  }
  if (reservation.stay_status === "checked_out") {
    throw new Error("Reserva já finalizada. Altere apenas reservas em andamento.");
  }
}

export async function fetchReservation(reservationId: string) {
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

export async function assertHotelOwner(hotelId: string, ownerId: string) {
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

async function insertReservationEvent(params: InsertReservationEventParams) {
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

async function updateReservation(
  id: string,
  updates: TablesUpdate<"hotel_reservations">,
) {
  const { data, error } = await supabaseServiceRole
    .from("hotel_reservations")
    .update(updates)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  return data as Tables<"hotel_reservations"> | null;
}

async function fetchWingName(wingId: string) {
  const { data } = await supabaseServiceRole
    .from("hotel_wings")
    .select("name")
    .eq("id", wingId)
    .maybeSingle();

  return data?.name ?? null;
}

async function replaceReservationPets(params: ReplaceReservationPetsParams) {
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

const defaultDeps: ReservationEditingDeps = {
  fetchReservation,
  assertHotelOwner,
  fetchWing,
  wingSupportsRequest,
  isRangeBlocked,
  fetchWingReservations,
  assertWingAvailability,
  calculateStayQuote,
  updateReservation,
  fetchWingName,
  insertReservationEvent,
  ensurePetsForTutor,
  getPetRecordByDescriptor,
  replaceReservationPets,
};

function getActorFields(context: ReservationEditingContext) {
  return {
    actorId: context.actor.id,
    actorName: context.actor.name ?? null,
    actorEmail: context.actor.email ?? null,
  };
}

export async function logReservationMessageSent(
  params: {
    reservationId: string;
    templateId: MessageTemplateId;
    message: string;
  },
  context: ReservationEditingContext,
  deps: ReservationEditingDeps = defaultDeps,
) {
  const reservation = await deps.fetchReservation(params.reservationId);
  await deps.assertHotelOwner(reservation.hotel_id, context.ownerId);

  await deps.insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: reservation.status,
    eventType: "whatsapp_message_sent",
    note: params.message,
    changesJson: { templateId: params.templateId },
    ...getActorFields(context),
  });
}

export async function updateReservationWing(
  params: UpdateReservationWingParams,
  context: ReservationEditingContext,
  deps: ReservationEditingDeps = defaultDeps,
) {
  const reservation = await deps.fetchReservation(params.reservationId);
  await deps.assertHotelOwner(reservation.hotel_id, context.ownerId);
  assertReservationEditable(reservation);

  const wing = await deps.fetchWing(params.newWingId, reservation.hotel_id);
  if (reservation.wing_id === wing.id) {
    throw new Error("Selecione uma ala diferente para atualizar a reserva.");
  }
  const petDetails = parsePetDetails(reservation.pet_details);
  const species = petDetails
    .map((pet) => pet.species)
    .filter((value): value is Database["public"]["Enums"]["pet_species"] => Boolean(value));

  if (species.length && !deps.wingSupportsRequest({ wing, species, petCount: reservation.pet_count })) {
    throw new Error("A ala selecionada não suporta a espécie ou quantidade informada.");
  }

  if (deps.isRangeBlocked(wing, reservation.check_in_date, reservation.check_out_date)) {
    throw new Error("A ala selecionada está bloqueada para este período.");
  }

  const existing = await deps.fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: reservation.check_in_date, end: reservation.check_out_date },
    client: supabaseServiceRole,
  });

  await deps.assertWingAvailability({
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
    const quote = deps.calculateStayQuote({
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

  const updated = await deps.updateReservation(reservation.id, updates);

  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  const oldWingName = reservation.wing_id ? await deps.fetchWingName(reservation.wing_id) : null;

  const baseNote = `Ala alterada${oldWingName ? ` de ${oldWingName}` : ""} para ${wing.name}.`;
  const note = [baseNote, params.recalculatePrice ? "Valor recalculado." : null, params.note?.trim() || null]
    .filter(Boolean)
    .join(" ");

  await deps.insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "wing_changed",
    note: note || null,
    ...getActorFields(context),
  });

  return updated as Tables<"hotel_reservations">;
}

export async function updateReservationDates(
  params: UpdateReservationDatesParams,
  context: ReservationEditingContext,
  deps: ReservationEditingDeps = defaultDeps,
) {
  if (params.newCheckOutDate <= params.newCheckInDate) {
    throw new Error("A data de saída precisa ser posterior à data de entrada.");
  }

  const reservation = await deps.fetchReservation(params.reservationId);
  await deps.assertHotelOwner(reservation.hotel_id, context.ownerId);
  assertReservationEditable(reservation);

  if (!reservation.wing_id) {
    throw new Error("Esta reserva não possui ala definida.");
  }

  const wing = await deps.fetchWing(reservation.wing_id, reservation.hotel_id);

  if (deps.isRangeBlocked(wing, params.newCheckInDate, params.newCheckOutDate)) {
    throw new Error("A ala está bloqueada para este novo período.");
  }

  const existing = await deps.fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: params.newCheckInDate, end: params.newCheckOutDate },
    client: supabaseServiceRole,
  });

  await deps.assertWingAvailability({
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
    quote = deps.calculateStayQuote({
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

  const updated = await deps.updateReservation(reservation.id, updates);

  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  const noteSegments = [
    `Datas alteradas de ${reservation.check_in_date} – ${reservation.check_out_date} para ${params.newCheckInDate} – ${params.newCheckOutDate}.`,
    params.recalculatePrice ? "Valor recalculado." : null,
  ].filter(Boolean);

  await deps.insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "dates_changed",
    note: noteSegments.join(" "),
    ...getActorFields(context),
  });

  return updated as Tables<"hotel_reservations">;
}

export async function updateReservationPets(
  params: UpdateReservationPetsParams,
  context: ReservationEditingContext,
  deps: ReservationEditingDeps = defaultDeps,
) {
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

  const reservation = await deps.fetchReservation(params.reservationId);
  await deps.assertHotelOwner(reservation.hotel_id, context.ownerId);
  assertReservationEditable(reservation);

  if (!reservation.wing_id) {
    throw new Error("Esta reserva não possui ala definida.");
  }

  if (!reservation.tutor_id) {
    throw new Error("Não foi possível localizar o tutor desta reserva.");
  }

  const wing = await deps.fetchWing(reservation.wing_id, reservation.hotel_id);
  const speciesList = params.petDetails.map((pet) => pet.species);

  if (!deps.wingSupportsRequest({ wing, species: speciesList, petCount: params.petCount })) {
    throw new Error("A ala selecionada não suporta a espécie ou quantidade informada.");
  }

  const existing = await deps.fetchWingReservations({
    hotelId: reservation.hotel_id,
    wingId: wing.id,
    cache: new Map(),
    dateRange: { start: reservation.check_in_date, end: reservation.check_out_date },
    client: supabaseServiceRole,
  });

  await deps.assertWingAvailability({
    reservations: existing.filter((item) => item.id !== reservation.id),
    wing,
    checkInDate: reservation.check_in_date,
    checkOutDate: reservation.check_out_date,
    petCount: params.petCount,
    tutorId: reservation.tutor_id,
  });

  const petRecords = await deps.ensurePetsForTutor({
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
    const record = deps.getPetRecordByDescriptor(petRecords, { name: pet.name, species: pet.species });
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

  const updated = await deps.updateReservation(reservation.id, {
    pet_count: params.petCount,
    pet_details: detailsWithIds,
    absent_pet_count: absentCount,
    updated_at: new Date().toISOString(),
  });

  if (!updated) throw new Error("Não foi possível atualizar a reserva.");

  await deps.replaceReservationPets({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    pets: detailsWithIds,
  });

  const noteSegments = [
    `Pets atualizados: ${reservation.pet_count} → ${params.petCount}.`,
    absentCount > 0 ? `${absentCount} pet(s) não compareceu(aram).` : null,
    params.note?.trim() || null,
  ].filter(Boolean);

  await deps.insertReservationEvent({
    reservationId: reservation.id,
    hotelId: reservation.hotel_id,
    status: updated.status,
    eventType: "pets_updated",
    note: noteSegments.join(" "),
    ...getActorFields(context),
  });

  return updated as Tables<"hotel_reservations">;
}
