import { supabase } from "@/integrations/supabase/client";
import type { ClientWithPets, Pet, PetTutor, Tutor } from "./types";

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
    let petsMap = new Map<string, Pet>();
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

export async function fetchClientReservationStats(
    hotelId: string,
    tutorId: string
): Promise<{ count: number; lastDate: string | null }> {
    const { data, error } = await supabase
        .from("hotel_reservations")
        .select("id, check_out_date")
        .eq("hotel_id", hotelId)
        .eq("tutor_id", tutorId)
        .order("check_out_date", { ascending: false })
        .limit(1);

    if (error) throw error;

    const { count } = await supabase
        .from("hotel_reservations")
        .select("*", { count: "exact", head: true })
        .eq("hotel_id", hotelId)
        .eq("tutor_id", tutorId);

    const reservations = data as { id: string; check_out_date: string }[] | null;

    return {
        count: count ?? 0,
        lastDate: reservations && reservations.length > 0 ? reservations[0].check_out_date : null,
    };
}
