"use server";

import { createSupabaseServerClient } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { User } from "@supabase/supabase-js";

export type ActionResult<T> =
    | { success: true; data: T }
    | { success: false; error: string };

export type AuthenticatedContext = {
    user: User;
    serverClient: ReturnType<typeof createSupabaseServerClient> extends Promise<infer T> ? T : never;
};

export type HotelOwnerContext = AuthenticatedContext & {
    hotel: Pick<Tables<"hotels">, "id" | "owner_id">;
};

/**
 * Require authenticated user for server action
 */
export async function requireAuth(
    errorMessage = "É preciso estar autenticado para realizar esta ação."
): Promise<AuthenticatedContext> {
    const serverClient = await createSupabaseServerClient();
    const { data: authData, error: authError } = await serverClient.auth.getUser();

    if (authError) {
        throw authError;
    }
    if (!authData?.user) {
        throw new Error(errorMessage);
    }

    return { user: authData.user, serverClient };
}

/**
 * Require authenticated user is the owner of the hotel
 */
export async function requireHotelOwner(
    hotelId: string,
    errorMessage = "Você não tem permissão para realizar esta ação neste hotel."
): Promise<HotelOwnerContext> {
    const { user, serverClient } = await requireAuth();

    const { data: hotel, error: hotelError } = await supabaseServiceRole
        .from("hotels")
        .select("id, owner_id")
        .eq("id", hotelId)
        .maybeSingle<Pick<Tables<"hotels">, "id" | "owner_id">>();

    if (hotelError) {
        throw hotelError;
    }
    if (!hotel) {
        throw new Error("Hotel não encontrado.");
    }
    if (hotel.owner_id !== user.id) {
        throw new Error(errorMessage);
    }

    return { user, serverClient, hotel };
}

/**
 * Get authenticated user's hotel (for single-hotel workflows)
 */
export async function requireUserHotel(
    fields: string = "id, owner_id, reservation_hold_hours"
): Promise<AuthenticatedContext & { hotel: Tables<"hotels"> }> {
    const { user, serverClient } = await requireAuth();

    const { data: hotel, error: hotelError } = await serverClient
        .from("hotels")
        .select(fields)
        .eq("owner_id", user.id)
        .maybeSingle();

    if (hotelError) {
        throw hotelError;
    }
    if (!hotel) {
        throw new Error("Hotel não encontrado.");
    }

    return { user, serverClient, hotel: hotel as unknown as Tables<"hotels"> };
}

/**
 * Wrap action in try-catch and return ActionResult
 */
export async function safeAction<T>(
    fn: () => Promise<T>
): Promise<ActionResult<T>> {
    try {
        const data = await fn();
        return { success: true, data };
    } catch (error) {
        const message = error instanceof Error ? error.message : "Erro desconhecido.";
        return { success: false, error: message };
    }
}
