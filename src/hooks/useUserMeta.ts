"use client";

import { useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";

/**
 * Hook for calculating user display metadata
 * Eliminates duplication between AppShell and AppSidebar
 */
export function useUserMeta() {
    const { user } = useAuth();

    const userInitial = useMemo(
        () =>
            user?.user_metadata?.full_name?.[0]?.toUpperCase() ||
            user?.email?.[0]?.toUpperCase() ||
            "U",
        [user]
    );

    const userName = user?.user_metadata?.full_name || "Usuário";
    const userEmail = user?.email || "";

    return { user, userInitial, userName, userEmail };
}
