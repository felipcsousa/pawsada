'use server';

import { validateCheckoutExtension as coreValidateCheckoutExtension } from "@/domains/reservations";
import type { MessageTemplateId } from "@/domains/reservations";
import { requireAuth } from "@/lib/actions/commonActionUtils";
import {
  assertHotelOwner,
  fetchReservation,
  logReservationMessageSent as logReservationMessageSentService,
  updateReservationDates as updateReservationDatesService,
  updateReservationPets as updateReservationPetsService,
  updateReservationWing as updateReservationWingService,
  type ReservationEditingContext,
  type UpdateReservationDatesParams,
  type UpdateReservationPetsParams,
  type UpdateReservationWingParams,
} from "@/domains/reservations/services/reservationEditing";

type AuthenticatedUser = Awaited<ReturnType<typeof requireAuth>>["user"];

function buildReservationEditingContext(user: AuthenticatedUser): ReservationEditingContext {
  return {
    ownerId: user.id,
    actor: {
      id: user.id,
      name: (user.user_metadata?.full_name as string | undefined) ?? null,
      email: user.email ?? null,
    },
  };
}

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

export async function logReservationMessageSent(params: {
  reservationId: string;
  templateId: MessageTemplateId;
  message: string;
}) {
  const { user } = await requireAuth("É preciso estar autenticado para registrar mensagens.");
  await logReservationMessageSentService(params, buildReservationEditingContext(user));
}

export async function updateReservationWing(params: UpdateReservationWingParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");
  return updateReservationWingService(params, buildReservationEditingContext(user));
}

export async function updateReservationDates(params: UpdateReservationDatesParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");
  return updateReservationDatesService(params, buildReservationEditingContext(user));
}

export async function updateReservationPets(params: UpdateReservationPetsParams) {
  const { user } = await requireAuth("É preciso estar autenticado para alterar reservas.");
  return updateReservationPetsService(params, buildReservationEditingContext(user));
}
