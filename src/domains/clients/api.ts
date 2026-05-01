import { supabase } from "@/integrations/supabase/client";
import type { ClientWithPets, Pet, PetTutor, Tutor } from "@/domains/clients/types";

interface FetchClientsOptions {
    hotelId: string;
    searchQuery?: string;
}

export async function fetchClients({
    hotelId,
    searchQuery,
}: FetchClientsOptions): Promise<ClientWithPets[]> {
    // Fetch all tutors for the hotel
    let tutorQuery = supabase
        .from("hotel_tutors")
        .select("*")
        .eq("hotel_id", hotelId)
        .order("full_name", { ascending: true });

    if (searchQuery && searchQuery.trim()) {
        const term = `%${searchQuery.trim().toLowerCase()}%`;
        tutorQuery = tutorQuery.or(
            `normalized_name.ilike.${term},normalized_whatsapp.ilike.${term},email.ilike.${term}`
        );
    }

    const { data: tutors, error: tutorError } = await tutorQuery;
    if (tutorError) throw tutorError;
    if (!tutors || tutors.length === 0) return [];

    const tutorIds = tutors.map((t: Tutor) => t.id);

    // Fetch pet-tutor relationships
    const { data: petTutors, error: ptError } = await supabase
        .from("hotel_pet_tutors")
        .select("*")
        .eq("hotel_id", hotelId)
        .in("tutor_id", tutorIds);

    if (ptError) throw ptError;

    const petIds = (petTutors ?? []).map((pt: PetTutor) => pt.pet_id);

    // Fetch pets
    const petsMap = new Map<string, Pet>();
    if (petIds.length > 0) {
        const { data: pets, error: petsError } = await supabase
            .from("hotel_pets")
            .select("*")
            .in("id", petIds);

        if (petsError) throw petsError;
        (pets ?? []).forEach((pet: Pet) => petsMap.set(pet.id, pet));
    }

    // Build tutor -> pets map
    const tutorPetsMap = new Map<string, Pet[]>();
    (petTutors ?? []).forEach((pt: PetTutor) => {
        const pet = petsMap.get(pt.pet_id);
        if (pet) {
            const existing = tutorPetsMap.get(pt.tutor_id) ?? [];
            existing.push(pet);
            tutorPetsMap.set(pt.tutor_id, existing);
        }
    });

    // Combine into ClientWithPets
    const clients: ClientWithPets[] = tutors.map((tutor: Tutor) => ({
        ...tutor,
        pets: tutorPetsMap.get(tutor.id) ?? [],
    }));

    return clients;
}
