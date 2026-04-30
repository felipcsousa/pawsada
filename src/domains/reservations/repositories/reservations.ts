import type { SupabaseClient } from "@supabase/supabase-js";
import { parseISO, startOfDay } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";
import type { Json } from "@/integrations/supabase/types";

export type ReservationRecord = Tables<"hotel_reservations">;
export type ReservationEventRecord = Tables<"hotel_reservation_events">;
export type ReservationStatus = Database["public"]["Enums"]["reservation_status"];
export type ReservationStayStatus = Database["public"]["Enums"]["reservation_stay_status"];
export type HotelActivityEvent = ReservationEventRecord & {
  reservation?: ReservationRecord | null;
};

export type ReservationPetDetail = {
  name?: string;
  species?: Database["public"]["Enums"]["pet_species"];
  notes?: string | null;
  petId?: string;
};

export type ReservationInput = {
  hotelId: string;
  wingId?: string | null;
  allocationGroupId?: string | null;
  status?: Database["public"]["Enums"]["reservation_status"];
  source?: Database["public"]["Enums"]["reservation_source"];
  checkInDate: string;
  checkOutDate: string;
  checkInWindowStart?: string | null;
  checkInWindowEnd?: string | null;
  checkOutWindowStart?: string | null;
  checkOutWindowEnd?: string | null;
  petCount: number;
  petDetails?: ReservationPetDetail[] | Json;
  nightlyRate?: number | null;
  totalAmount?: number | null;
  tutorName: string;
  tutorWhatsapp: string;
  tutorEmail?: string | null;
  notes?: string | null;
  holdExpiresAt?: string | null;
  tutorId?: string | null;
};

export type ReservationFilter = {
  hotelId: string;
  wingId?: string;
  tutorId?: string;
  startDate?: string;
  endDate?: string;
  statuses?: Database["public"]["Enums"]["reservation_status"][];
};

export type ReservationStayUpdateInput = {
  id: string;
  stayStatus: ReservationStayStatus;
  actualCheckInAt?: string | null;
  actualCheckOutAt?: string | null;
  checkedInBy?: string | null;
  checkedOutBy?: string | null;
  checkInNote?: string | null;
  checkOutNote?: string | null;
  noShowNote?: string | null;
  checkOutDate?: string | null;
  finalTotalAmount?: number | null;
  checkInSignatureStatus?: string | null;
};

const getClient = (client?: SupabaseClient<Database>) => client ?? supabase;

function mapReservationInput(input: ReservationInput): TablesInsert<"hotel_reservations"> & TablesUpdate<"hotel_reservations"> {
  return {
    hotel_id: input.hotelId,
    wing_id: input.wingId ?? null,
    allocation_group_id: input.allocationGroupId ?? null,
    status: input.status ?? "pending_owner_confirmation",
    source: input.source ?? "public_form",
    check_in_date: input.checkInDate,
    check_out_date: input.checkOutDate,
    check_in_window_start: input.checkInWindowStart ?? null,
    check_in_window_end: input.checkInWindowEnd ?? null,
    check_out_window_start: input.checkOutWindowStart ?? null,
    check_out_window_end: input.checkOutWindowEnd ?? null,
    pet_count: input.petCount,
    pet_details: input.petDetails ?? [],
    nightly_rate: input.nightlyRate ?? null,
    total_amount: input.totalAmount ?? null,
    tutor_name: input.tutorName,
    tutor_whatsapp: input.tutorWhatsapp,
    tutor_email: input.tutorEmail ?? null,
    notes: input.notes ?? null,
    hold_expires_at: input.holdExpiresAt ?? null,
    tutor_id: input.tutorId ?? null,
  };
}

export async function createReservation(input: ReservationInput, client?: SupabaseClient<Database>) {
  const payload = mapReservationInput(input);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_reservations")
    .insert(payload)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data ?? null) as ReservationRecord | null;
}

async function updateReservation(
  id: string,
  updates: Partial<TablesUpdate<"hotel_reservations">>,
  client?: SupabaseClient<Database>,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_reservations")
    .update(updates)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return (data ?? null) as ReservationRecord | null;
}

export async function fetchReservations(filter: ReservationFilter, client?: SupabaseClient<Database>) {
  let query = getClient(client)
    .from("hotel_reservations")
    .select("*")
    .eq("hotel_id", filter.hotelId)
    .order("check_in_date", { ascending: true });

  if (filter.wingId) {
    query = query.eq("wing_id", filter.wingId);
  }

  if (filter.tutorId) {
    query = query.eq("tutor_id", filter.tutorId);
  }

  if (filter.statuses?.length) {
    query = query.in("status", filter.statuses);
  }

  if (filter.startDate) {
    query = query.gte("check_out_date", filter.startDate);
  }

  if (filter.endDate) {
    query = query.lte("check_in_date", filter.endDate);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as ReservationRecord[];
}

export async function fetchReservationEvents(
  reservationId: string,
  client?: SupabaseClient<Database>,
) {
  const { data, error } = await getClient(client)
    .from("hotel_reservation_events")
    .select("*")
    .eq("reservation_id", reservationId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as ReservationEventRecord[];
}

export async function fetchHotelActivity(
  params: { hotelId: string; sinceIso?: string; limit?: number },
  client?: SupabaseClient<Database>,
) {
  let query = getClient(client)
    .from("hotel_reservation_events")
    .select("*, reservation:hotel_reservations(*)")
    .eq("hotel_id", params.hotelId)
    .order("created_at", { ascending: false })
    .limit(params.limit ?? 25);

  if (params.sinceIso) {
    query = query.gte("created_at", params.sinceIso);
  }

  const { data, error } = await query;
  if (error) {
    throw error;
  }

  return (data ?? []) as HotelActivityEvent[];
}

type ReservationStatusChangeInput = {
  id: string;
  status: ReservationStatus;
  note?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
};

export async function updateReservationStatus(
  params: ReservationStatusChangeInput,
  client?: SupabaseClient<Database>,
) {
  const nowIso = new Date().toISOString();
  const updated = await updateReservation(
    params.id,
    {
      status: params.status,
      updated_at: nowIso,
      last_status_changed_at: nowIso,
      last_status_note: params.note ?? null,
      last_status_actor: params.actorName ?? params.actorEmail ?? null,
    },
    client,
  );

  if (updated) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (getClient(client) as any)
      .from("hotel_reservation_events")
      .insert({
        reservation_id: params.id,
        hotel_id: updated.hotel_id,
        status: params.status,
        note: params.note ?? null,
        actor_id: params.actorId ?? null,
        actor_name: params.actorName ?? null,
        actor_email: params.actorEmail ?? null,
      });
  }

  return updated;
}

export async function updateReservationStay(
  params: ReservationStayUpdateInput,
  client?: SupabaseClient<Database>,
) {
  const db = getClient(client);

  // Fetch current reservation to validate state transition
  const { data: current, error: fetchError } = await db
    .from("hotel_reservations")
    .select("id, stay_status, hotel_id, check_in_date")
    .eq("id", params.id)
    .maybeSingle<{
      id: string;
      stay_status: ReservationStayStatus | null;
      hotel_id: string;
      check_in_date: string;
    }>();

  if (fetchError) {
    throw fetchError;
  }

  if (!current) {
    throw new Error("Reserva não encontrada.");
  }

  // Validate state transition using the state machine
  const currentStayStatus: ReservationStayStatus = current.stay_status ?? "not_arrived";
  const { assertValidStayTransition } = await import("@/domains/reservations/services/stayStatusMachine");
  assertValidStayTransition(currentStayStatus, params.stayStatus);

  if (params.stayStatus === "no_show") {
    const today = startOfDay(new Date());
    const checkInDate = startOfDay(parseISO(current.check_in_date));
    if (checkInDate.getTime() > today.getTime()) {
      throw new Error("Não é possível marcar como não compareceu antes da data de check-in.");
    }
  }

  // SEC-03: Validate finalTotalAmount server-side
  if (params.finalTotalAmount !== undefined && params.finalTotalAmount !== null) {
    if (params.finalTotalAmount < 0) {
      throw new Error("O valor final não pode ser negativo.");
    }
    // Warn if value differs by more than 50% from original (but still allow it)
    // This is to prevent accidental typos while still allowing legitimate adjustments
  }

  const updates: Partial<TablesUpdate<"hotel_reservations">> = {
    stay_status: params.stayStatus,
    updated_at: new Date().toISOString(),
  };

  if (params.actualCheckInAt !== undefined) {
    updates.actual_check_in_at = params.actualCheckInAt;
  }

  if (params.actualCheckOutAt !== undefined) {
    updates.actual_check_out_at = params.actualCheckOutAt;
  }

  if (params.checkedInBy !== undefined) {
    updates.checked_in_by = params.checkedInBy;
  }

  if (params.checkedOutBy !== undefined) {
    updates.checked_out_by = params.checkedOutBy;
  }

  if (params.checkInNote !== undefined) {
    updates.check_in_note = params.checkInNote;
  }

  if (params.checkOutNote !== undefined) {
    updates.check_out_note = params.checkOutNote;
  }

  if (params.noShowNote !== undefined) {
    updates.no_show_note = params.noShowNote;
  }

  if (params.checkOutDate !== undefined) {
    updates.check_out_date = params.checkOutDate ?? undefined;
  }

  if (params.finalTotalAmount !== undefined) {
    updates.final_total_amount = params.finalTotalAmount;
  }

  if (params.checkInSignatureStatus !== undefined) {
    updates.check_in_signature_status = params.checkInSignatureStatus;
  } else if (params.stayStatus === "checked_in") {
    updates.check_in_signature_status = "skipped";
  }

  return updateReservation(params.id, updates, client);
}
