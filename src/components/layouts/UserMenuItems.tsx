"use client";

import Link from "next/link";
import { Settings, UserRound, LogOut } from "lucide-react";
import { useLogout } from "@/hooks/useLogout";

type UserMenuItemsProps = {
    onItemClick?: () => void;
    variant?: "drawer" | "sidebar";
};

/**
 * Shared user menu items (Account, Settings, Logout)
 * Used by both AppShell drawer and AppSidebar dropdown
 */
export function UserMenuItems({ onItemClick, variant = "drawer" }: UserMenuItemsProps) {
    const { handleLogout, isLoggingOut } = useLogout();

    const linkClass =
        variant === "drawer"
            ? "flex items-center gap-3 px-3 py-3 text-sm font-medium text-ink-800 hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
            : "flex items-center gap-2 px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

    const buttonClass =
        variant === "drawer"
            ? "flex items-center gap-3 px-3 py-3 text-left text-sm font-medium text-destructive hover:bg-ink-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
            : "flex items-center gap-2 px-3 py-2 text-left text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2";

    const iconClass = variant === "drawer" ? "h-4 w-4" : "size-4";

    return (
        <>
            <Link
                href="/settings/account"
                className={linkClass}
                onClick={onItemClick}
            >
                <UserRound className={iconClass} />
                <span>Conta</span>
            </Link>
            <Link
                href="/settings"
                className={linkClass}
                onClick={onItemClick}
            >
                <Settings className={iconClass} />
                <span>Configurações</span>
            </Link>
            <button
                type="button"
                className={buttonClass}
                onClick={async () => {
                    onItemClick?.();
                    await handleLogout();
                }}
                disabled={isLoggingOut}
                aria-busy={isLoggingOut}
                aria-label={isLoggingOut ? "Saindo da conta..." : "Sair da conta"}
            >
                <LogOut className={iconClass} />
                <span>{isLoggingOut ? "Saindo..." : "Sair"}</span>
            </button>
        </>
    );
}
