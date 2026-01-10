'use server';

import { createSupabaseServerClient } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import { internalReservationSchema } from "@/lib/reservations/reservationSchemas";
import { processReservationCreation } from "@/lib/reservations/createReservationFlow";
import { searchTutors } from "@/lib/supabase/tutors";

type MinimalHotel = Pick<Tables<"hotels">, "id" | "owner_id" | "reservation_hold_hours">;

export async function createInternalReservation(rawInput: unknown) {
  const input = internalReservationSchema.parse(rawInput);

  // SEC-02: Use factory with cookies to get proper auth context
  const supabaseServer = await createSupabaseServerClient();

  const {
    data: authData,
    error: authError,
  } = await supabaseServer.auth.getUser();

  if (authError) {
    throw authError;
  }
  if (!authData?.user) {
    throw new Error("É preciso estar autenticado para criar reservas.");
  }

  const { data: hotel, error: hotelError } = await supabaseServer
    .from("hotels")
    .select("id, owner_id, reservation_hold_hours")
    .eq("id", input.hotelId)
    .maybeSingle<MinimalHotel>();

  if (hotelError) {
    throw hotelError;
  }
  if (!hotel) {
    throw new Error("Hotel não encontrado.");
  }
  if (hotel.owner_id !== authData.user.id) {
    throw new Error("Você não tem permissão para criar reservas neste hotel.");
  }
  return processReservationCreation({
    payload: {
      hotel,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      petCount: input.petCount,
      tutorName: input.tutorName,
      tutorWhatsapp: input.tutorWhatsapp,
      tutorEmail: input.tutorEmail || null,
      notes: input.notes ?? null,
      assignments: input.assignments,
      allocationGroupId: input.allocationGroupId,
      source: "internal",
    },
    serviceClient: supabaseServiceRole,
    serverClient: supabaseServer,
  });
}

export async function searchTutorsAction(query: string) {
  const supabaseServer = await createSupabaseServerClient();

  const {
    data: authData,
    error: authError,
  } = await supabaseServer.auth.getUser();

  if (authError) {
    throw authError;
  }
  if (!authData?.user) {
    throw new Error("É preciso estar autenticado para buscar tutores.");
  }

  // Get user's hotel
  const { data: hotel, error: hotelError } = await supabaseServer
    .from("hotels")
    .select("id")
    .eq("owner_id", authData.user.id)
    .maybeSingle<{ id: string }>();

  if (hotelError) {
    throw hotelError;
  }
  if (!hotel) {
    throw new Error("Hotel não encontrado.");
  }

  return searchTutors({
    hotelId: hotel.id,
    query,
    limit: 10,
  });
}
