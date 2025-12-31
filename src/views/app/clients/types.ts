import { Tables } from "@/integrations/supabase/types";

// Base types from Supabase
export type Tutor = Tables<"hotel_tutors">;
export type Pet = Tables<"hotel_pets">;
export type PetTutor = Tables<"hotel_pet_tutors">;

// Extended Client type with pets
export interface ClientWithPets extends Tutor {
    pets: Pet[];
    reservation_count?: number;
    last_reservation_date?: string | null;
}

// Filter types
export type ClientFilterKey = "all" | "with_pets" | "recent";

export interface ClientFilter {
    key: ClientFilterKey;
    label: string;
}

export const CLIENT_FILTERS: ClientFilter[] = [
    { key: "all", label: "Todos" },
    { key: "with_pets", label: "Com Pets" },
    { key: "recent", label: "Recentes" },
];
