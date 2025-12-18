import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import { normalizeTextKey } from "@/lib/utils/text";

export type PetRecord = Tables<"hotel_pets">;

type PetDescriptor = {
  name: string;
  species: Database["public"]["Enums"]["pet_species"];
  notes?: string | null;
};

const getClient = (client?: SupabaseClient<Database>) => client ?? supabase;

export const buildPetKey = (pet: { name: string; species: Database["public"]["Enums"]["pet_species"] }) => {
  return `${normalizeTextKey(pet.name)}::${pet.species}`;
};

async function fetchExistingPets(params: {
  hotelId: string;
  keys: string[];
  client?: SupabaseClient<Database>;
}) {
  if (!params.keys.length) {
    return [];
  }

  const normalizedNames = params.keys.map((key) => key.split("::")[0]);

  const { data, error } = await getClient(params.client)
    .from("hotel_pets")
    .select("*")
    .eq("hotel_id", params.hotelId)
    .in("normalized_name", normalizedNames);

  if (error) {
    throw error;
  }

  return (data ?? []) as PetRecord[];
}

export async function ensurePetsForTutor(params: {
  hotelId: string;
  tutorId: string;
  pets: PetDescriptor[];
  client?: SupabaseClient<Database>;
}) {
  if (!params.pets.length) {
    return new Map<string, PetRecord>();
  }

  const uniquePetsMap = new Map<string, PetDescriptor>();
  params.pets.forEach((pet) => {
    const key = buildPetKey(pet);
    if (!uniquePetsMap.has(key)) {
      uniquePetsMap.set(key, pet);
    }
  });

  const lookupKeys = Array.from(uniquePetsMap.keys());
  const existingPets = await fetchExistingPets({
    hotelId: params.hotelId,
    keys: lookupKeys,
    client: params.client,
  });

  const existingMap = new Map<string, PetRecord>();
  existingPets.forEach((pet) => {
    const key = buildPetKey({ name: pet.name, species: pet.species });
    existingMap.set(key, pet);
  });

  const missing = lookupKeys.filter((key) => !existingMap.has(key));
  if (missing.length) {
    const payload = missing.map((key) => {
      const descriptor = uniquePetsMap.get(key)!;
      return {
        hotel_id: params.hotelId,
        name: descriptor.name,
        normalized_name: normalizeTextKey(descriptor.name),
        species: descriptor.species,
        notes: descriptor.notes ?? null,
      };
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (getClient(params.client) as any)
      .from("hotel_pets")
      .insert(payload)
      .select("*");

    if (error) {
      throw error;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data as any[] ?? []).forEach((pet) => {
      const record = pet as PetRecord;
      const key = buildPetKey({ name: record.name, species: record.species });
      existingMap.set(key, record);
    });
  }

  const petTutorLinks = Array.from(existingMap.values()).map((pet) => ({
    hotel_id: params.hotelId,
    pet_id: pet.id,
    tutor_id: params.tutorId,
  }));

  if (petTutorLinks.length) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: linkError } = await (getClient(params.client) as any)
      .from("hotel_pet_tutors")
      .upsert(petTutorLinks, { onConflict: "pet_id,tutor_id" });

    if (linkError) {
      throw linkError;
    }
  }

  return existingMap;
}

export function getPetRecordByDescriptor(
  pets: Map<string, PetRecord>,
  descriptor: { name: string; species: Database["public"]["Enums"]["pet_species"] },
) {
  return pets.get(buildPetKey(descriptor));
}
