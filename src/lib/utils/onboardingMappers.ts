import type { Tables } from "@/integrations/supabase/types";
import type { Step1Data, Step2Data, Step3Data } from "@/lib/schemas/onboardingSchemas";

type HotelRecord = Tables<"hotels">;

type AddressFromDb = {
    cep?: string;
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
};

function normalizeTime(value: string | undefined, fallback: string): string {
    if (!value) return fallback;
    const match = value.match(/^(\d{2}:\d{2})/);
    return match ? match[1] : fallback;
}

/**
 * Maps a hotel record from DB to Step1Data format for onboarding store hydration.
 */
export function mapHotelToStep1(hotel: HotelRecord): Step1Data {
    const address = (hotel.address as AddressFromDb) || {};

    return {
        hotelName: hotel.name || "",
        address: {
            cep: address.cep || "",
            street: address.street || "",
            number: address.number || "",
            complement: address.complement,
            neighborhood: address.neighborhood || "",
            city: address.city || "",
            state: address.state || "",
        },
        whatsapp: hotel.whatsapp || "",
        showWhatsappPublic: hotel.show_whatsapp_public ?? true,
        email: hotel.email || "",
        showEmailPublic: hotel.show_email_public ?? true,
        checkInTime: normalizeTime(hotel.check_in_time, "14:00"),
        checkOutTime: normalizeTime(hotel.check_out_time, "12:00"),
        showHoursPublic: hotel.show_hours_public ?? true,
    };
}

/**
 * Maps a hotel record from DB to Step2Data format for onboarding store hydration.
 */
export function mapHotelToStep2(hotel: HotelRecord): Step2Data {
    return {
        acceptsDogs: hotel.accepts_dogs ?? false,
        acceptsCats: hotel.accepts_cats ?? false,
        dogSizes: (hotel.dog_sizes as ("small" | "medium" | "large")[]) ?? [],
        notes: hotel.notes ?? undefined,
    };
}

/**
 * Maps a hotel record from DB to Step3Data format for onboarding store hydration.
 */
export function mapHotelToStep3(hotel: HotelRecord): Step3Data {
    return {
        requiresVaccination: hotel.requires_vaccination ?? true,
        description: hotel.description || "",
        showDescriptionPublic: hotel.show_description_public ?? true,
        coverImage: undefined, // File objects are not persisted
        coverImageUrl: hotel.cover_image_url ?? null,
    };
}

export type OnboardingTask = {
    key: "identity" | "species" | "publicPage";
    title: string;
    description: string;
    done: boolean;
};

const EMPTY_ADDRESS: AddressFromDb = {};

export function getOnboardingTasksProgress(hotel: HotelRecord | null) {
    const address = (hotel?.address as AddressFromDb | undefined) ?? EMPTY_ADDRESS;
    const identityReady = Boolean(
        hotel?.name &&
            hotel.name.trim().length >= 3 &&
            address.cep &&
            address.street &&
            address.number &&
            address.neighborhood &&
            address.city &&
            address.state &&
            hotel?.whatsapp &&
            hotel?.email &&
            hotel?.check_in_time &&
            hotel?.check_out_time,
    );
    const hasSpecies = Boolean(hotel && (hotel.accepts_dogs || hotel.accepts_cats));
    const dogSizesValid = !hotel?.accepts_dogs || (hotel.dog_sizes && hotel.dog_sizes.length > 0);
    const speciesReady = hasSpecies && dogSizesValid;
    const descriptionLength = hotel?.description ? hotel.description.trim().length : 0;
    const publicPageReady = Boolean(descriptionLength >= 40 && hotel?.slug);

    const tasks: OnboardingTask[] = [
        {
            key: "identity",
            title: "Identidade do hotel",
            description: "Nome, endereço e contatos principais",
            done: identityReady,
        },
        {
            key: "species",
            title: "Especialidades e portes",
            description: "Espécies atendidas e portes aceitos",
            done: speciesReady,
        },
        {
            key: "publicPage",
            title: "Página pública",
            description: "Descrição e endereço público",
            done: publicPageReady,
        },
    ];

    const allTasksDone = tasks.every((task) => task.done);

    return { tasks, allTasksDone };
}
