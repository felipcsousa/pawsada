import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type ReservationPetLink = {
  reservationId: string;
  hotelId: string;
  petId: string;
  petName: string;
  species: Database["public"]["Enums"]["pet_species"];
  notes?: string | null;
};

const getClient = (client?: SupabaseClient<Database>) => client ?? supabase;

export async function linkPetsToReservation(
  pets: ReservationPetLink[],
  client?: SupabaseClient<Database>,
) {
  if (!pets.length) return;

  const payload = pets.map((pet) => ({
    reservation_id: pet.reservationId,
    hotel_id: pet.hotelId,
    pet_id: pet.petId,
    pet_name_snapshot: pet.petName,
    pet_species_snapshot: pet.species,
    notes: pet.notes ?? null,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (getClient(client) as any)
    .from("hotel_reservation_pets")
    .insert(payload);

  if (error) {
    throw error;
  }
}
