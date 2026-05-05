"use server";

import { z } from "zod";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import { requireUserHotel } from "@/lib/actions/commonActionUtils";
import { checkRateLimit, RATE_LIMITS, RateLimitError } from "@/lib/rateLimit";
import { findOrCreateTutor, TutorRecord } from "@/domains/clients/repositories/tutors";
import { ensurePetsForTutor } from "@/domains/clients/repositories/pets";
import { normalizeTextKey } from "@/lib/utils/text";
import { normalizePhoneNumber } from "@/lib/utils/phone";
import type { Database, Tables } from "@/integrations/supabase/types";

export type PetRecord = Tables<"hotel_pets">;

// ─────────────────────────────────────────────────────────────────────────────
// Schemas
// ─────────────────────────────────────────────────────────────────────────────

const CreateClientSchema = z.object({
    fullName: z.string().min(2, "Nome deve ter ao menos 2 caracteres").max(100, "Nome muito longo"),
    whatsapp: z.string()
        .refine((v) => v.replace(/\D/g, "").length >= 10, "WhatsApp deve conter ao menos 10 dígitos")
        .refine((v) => v.replace(/\D/g, "").length <= 15, "WhatsApp muito longo"),
    email: z.string().email("Email inválido").max(255, "Email muito longo").optional().or(z.literal("")),
    notes: z.string().max(1000, "Observações muito longas").optional(),
});

const UpdateClientSchema = z.object({
    tutorId: z.string().uuid(),
    fullName: z.string().min(2, "Nome deve ter ao menos 2 caracteres").max(100, "Nome muito longo").optional(),
    email: z.string().email("Email inválido").max(255, "Email muito longo").optional().nullable(),
    notes: z.string().max(1000, "Observações muito longas").optional().nullable(),
});

const AddPetSchema = z.object({
    tutorId: z.string().uuid(),
    name: z.string().min(1, "Nome do pet é obrigatório").max(100, "Nome do pet muito longo"),
    species: z.enum(["dog", "cat"]),
    notes: z.string().max(1000, "Observações muito longas").optional(),
});

const UpdatePetSchema = z.object({
    petId: z.string().uuid(),
    name: z.string().min(1, "Nome do pet é obrigatório").max(100, "Nome do pet muito longo").optional(),
    notes: z.string().max(1000, "Observações muito longas").optional().nullable(),
});

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type PetInput = {
    name: string;
    species: Database["public"]["Enums"]["pet_species"];
    notes?: string | null;
};

export type CreateClientInput = z.infer<typeof CreateClientSchema> & {
    pets?: PetInput[];
};

export type UpdateClientInput = z.infer<typeof UpdateClientSchema>;
export type AddPetInput = z.infer<typeof AddPetSchema>;
export type UpdatePetInput = z.infer<typeof UpdatePetSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Actions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Creates a new client (tutor) with optional pets.
 */
export async function createClientAction(input: CreateClientInput): Promise<{
    success: boolean;
    tutor?: TutorRecord;
    pets?: Map<string, PetRecord>;
    isExisting?: boolean;
    error?: string;
}> {
    try {
        const parsed = CreateClientSchema.safeParse(input);
        if (!parsed.success) {
            return { success: false, error: parsed.error.errors[0].message };
        }

        const { hotel, user } = await requireUserHotel();

        const limit = await checkRateLimit(user.id, RATE_LIMITS.clientMutation);
        if (!limit.success) {
            return { success: false, error: new RateLimitError(limit).message };
        }

        const normalizedWhatsapp = normalizePhoneNumber(parsed.data.whatsapp);
        const existingLookup = await supabaseServiceRole
            .from("hotel_tutors")
            .select("id")
            .eq("hotel_id", hotel.id)
            .eq("normalized_whatsapp", normalizedWhatsapp)
            .maybeSingle();

        const isExisting = !!existingLookup.data;

        const tutor = await findOrCreateTutor(
            {
                hotelId: hotel.id,
                fullName: parsed.data.fullName,
                whatsapp: parsed.data.whatsapp,
                email: parsed.data.email || null,
                notes: parsed.data.notes || null,
            },
            supabaseServiceRole
        );

        let pets = new Map<string, PetRecord>();
        if (input.pets && input.pets.length > 0) {
            pets = await ensurePetsForTutor({
                hotelId: hotel.id,
                tutorId: tutor.id,
                pets: input.pets,
                client: supabaseServiceRole,
            });
        }

        return { success: true, tutor, pets, isExisting };
    } catch (error) {
        console.error("[createClientAction]", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Erro ao criar cliente",
        };
    }
}

/**
 * Updates an existing client (tutor) data.
 */
export async function updateClientAction(input: UpdateClientInput): Promise<{
    success: boolean;
    tutor?: TutorRecord;
    error?: string;
}> {
    try {
        const parsed = UpdateClientSchema.safeParse(input);
        if (!parsed.success) {
            return { success: false, error: parsed.error.errors[0].message };
        }

        const { hotel, user } = await requireUserHotel();

        const limit = await checkRateLimit(user.id, RATE_LIMITS.clientMutation);
        if (!limit.success) {
            return { success: false, error: new RateLimitError(limit).message };
        }

        // Verify tutor belongs to this hotel
        const { data: existingTutor, error: fetchError } = await supabaseServiceRole
            .from("hotel_tutors")
            .select("*")
            .eq("id", parsed.data.tutorId)
            .eq("hotel_id", hotel.id)
            .maybeSingle();

        if (fetchError) throw fetchError;
        if (!existingTutor) {
            return { success: false, error: "Cliente não encontrado" };
        }

        const updates: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };

        if (parsed.data.fullName !== undefined) {
            updates.full_name = parsed.data.fullName;
            updates.normalized_name = normalizeTextKey(parsed.data.fullName);
        }
        if (parsed.data.email !== undefined) {
            updates.email = parsed.data.email;
        }
        if (parsed.data.notes !== undefined) {
            updates.notes = parsed.data.notes;
        }

        const { data: updated, error: updateError } = await supabaseServiceRole
            .from("hotel_tutors")
            .update(updates)
            .eq("id", parsed.data.tutorId)
            .select("*")
            .maybeSingle();

        if (updateError) throw updateError;

        return { success: true, tutor: updated as TutorRecord };
    } catch (error) {
        console.error("[updateClientAction]", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Erro ao atualizar cliente",
        };
    }
}

/**
 * Adds a new pet to an existing client.
 */
export async function addPetToClientAction(input: AddPetInput): Promise<{
    success: boolean;
    pet?: PetRecord;
    error?: string;
}> {
    try {
        const parsed = AddPetSchema.safeParse(input);
        if (!parsed.success) {
            return { success: false, error: parsed.error.errors[0].message };
        }

        const { hotel, user } = await requireUserHotel();

        const limit = await checkRateLimit(user.id, RATE_LIMITS.clientMutation);
        if (!limit.success) {
            return { success: false, error: new RateLimitError(limit).message };
        }

        // Verify tutor belongs to this hotel
        const { data: existingTutor, error: fetchError } = await supabaseServiceRole
            .from("hotel_tutors")
            .select("id")
            .eq("id", parsed.data.tutorId)
            .eq("hotel_id", hotel.id)
            .maybeSingle();

        if (fetchError) throw fetchError;
        if (!existingTutor) {
            return { success: false, error: "Cliente não encontrado" };
        }

        const petsMap = await ensurePetsForTutor({
            hotelId: hotel.id,
            tutorId: parsed.data.tutorId,
            pets: [
                {
                    name: parsed.data.name,
                    species: parsed.data.species,
                    notes: parsed.data.notes || null,
                },
            ],
            client: supabaseServiceRole,
        });

        const pet = Array.from(petsMap.values())[0];
        return { success: true, pet };
    } catch (error) {
        console.error("[addPetToClientAction]", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Erro ao adicionar pet",
        };
    }
}

/**
 * Updates an existing pet's data.
 */
export async function updatePetAction(input: UpdatePetInput): Promise<{
    success: boolean;
    pet?: PetRecord;
    error?: string;
}> {
    try {
        const parsed = UpdatePetSchema.safeParse(input);
        if (!parsed.success) {
            return { success: false, error: parsed.error.errors[0].message };
        }

        const { hotel, user } = await requireUserHotel();

        const limit = await checkRateLimit(user.id, RATE_LIMITS.clientMutation);
        if (!limit.success) {
            return { success: false, error: new RateLimitError(limit).message };
        }

        // Verify pet belongs to this hotel
        const { data: existingPet, error: fetchError } = await supabaseServiceRole
            .from("hotel_pets")
            .select("*")
            .eq("id", parsed.data.petId)
            .eq("hotel_id", hotel.id)
            .maybeSingle();

        if (fetchError) throw fetchError;
        if (!existingPet) {
            return { success: false, error: "Pet não encontrado" };
        }

        const updates: Record<string, unknown> = {
            updated_at: new Date().toISOString(),
        };

        if (parsed.data.name !== undefined) {
            updates.name = parsed.data.name;
            updates.normalized_name = normalizeTextKey(parsed.data.name);
        }
        if (parsed.data.notes !== undefined) {
            updates.notes = parsed.data.notes;
        }

        const { data: updated, error: updateError } = await supabaseServiceRole
            .from("hotel_pets")
            .update(updates)
            .eq("id", parsed.data.petId)
            .select("*")
            .maybeSingle();

        if (updateError) throw updateError;

        return { success: true, pet: updated as PetRecord };
    } catch (error) {
        console.error("[updatePetAction]", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Erro ao atualizar pet",
        };
    }
}
