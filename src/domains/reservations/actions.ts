"use server";

import { requireAuth } from "@/lib/actions/commonActionUtils";
import { updateReservationStatus, updateReservationStay } from "@/domains/reservations/repositories/reservations";
import type { ReservationStatus, ReservationStayStatus } from "@/domains/reservations/repositories/reservations";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

async function assertUserCanMutateReservation(
  reservationId: string,
  userId: string,
  serverClient: SupabaseClient<Database>,
) {
  const { data: reservation, error: reservationError } = await serverClient
    .from("hotel_reservations")
    .select("id, hotel_id")
    .eq("id", reservationId)
    .maybeSingle<{ id: string; hotel_id: string }>();

  if (reservationError) {
    throw reservationError;
  }

  if (!reservation) {
    throw new Error("Reserva não encontrada.");
  }

  const { data: ownedHotel, error: hotelError } = await serverClient
    .from("hotels")
    .select("id")
    .eq("id", reservation.hotel_id)
    .eq("owner_id", userId)
    .maybeSingle<{ id: string }>();

  if (hotelError) {
    throw hotelError;
  }

  if (!ownedHotel) {
    throw new Error("Você não tem permissão para alterar esta reserva.");
  }
}

/**
 * Server action: update reservation status.
 * Derives actor identity from the authenticated session instead of trusting client payload.
 */
export async function updateReservationStatusAction(params: {
  reservationId: string;
  status: ReservationStatus;
  note?: string | null;
}) {
  const { user, serverClient } = await requireAuth(
    "É preciso estar autenticado para alterar o status da reserva.",
  );

  await assertUserCanMutateReservation(params.reservationId, user.id, serverClient);

  return updateReservationStatus({
    id: params.reservationId,
    status: params.status,
    note: params.note ?? undefined,
    actorId: user.id,
    actorName: (user.user_metadata?.full_name as string | undefined) ?? null,
    actorEmail: user.email ?? null,
  }, serverClient);
}

/**
 * Server action: update reservation stay status.
 * Derives actor identity (checkedInBy / checkedOutBy) from the authenticated session.
 */
export async function updateReservationStayAction(params: {
  reservationId: string;
  stayStatus: ReservationStayStatus;
  actualCheckInAt?: string | null;
  actualCheckOutAt?: string | null;
  checkInNote?: string | null;
  checkOutNote?: string | null;
  noShowNote?: string | null;
  checkOutDate?: string | null;
  finalTotalAmount?: number | null;
  checkInSignatureStatus?: string | null;
}) {
  const { user, serverClient } = await requireAuth(
    "É preciso estar autenticado para alterar a estadia da reserva.",
  );

  const actorId = user.id;

  await assertUserCanMutateReservation(params.reservationId, user.id, serverClient);

  return updateReservationStay({
    id: params.reservationId,
    stayStatus: params.stayStatus,
    actualCheckInAt: params.actualCheckInAt,
    actualCheckOutAt: params.actualCheckOutAt,
    checkedInBy: params.stayStatus === "checked_in" ? actorId : undefined,
    checkedOutBy: params.stayStatus === "checked_out" ? actorId : undefined,
    checkInNote: params.checkInNote,
    checkOutNote: params.checkOutNote,
    noShowNote: params.noShowNote,
    checkOutDate: params.checkOutDate,
    finalTotalAmount: params.finalTotalAmount,
    checkInSignatureStatus: params.checkInSignatureStatus,
  }, serverClient);
}
