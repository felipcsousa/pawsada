'use client';

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, LayoutDashboard, LogOut, MoreHorizontal, Settings, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useLogout } from "@/hooks/useLogout";

type AppShellProps = {
  children?: ReactNode;
};

const NAV_ITEMS: { label: string; to: string; icon: React.ElementType; key?: string }[] = [
  {
    label: "Hoje",
    to: "/today",
    icon: LayoutDashboard,
  },
  {
    label: "Calendário",
    to: "/calendar",
    icon: CalendarDays,
  },
  {
    label: "Reservas",
    to: "/reservations",
    icon: ClipboardList,
  },
];

const MORE_ITEM = {
  label: "Mais",
  key: "more",
  icon: MoreHorizontal,
  to: "", // Dummy path to satisfy type
};

export const AppShell = ({ children }: AppShellProps) => {
  const pathname = usePathname();
  const { user } = useAuth();
  const { handleLogout, isLoggingOut } = useLogout();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const userInitial = useMemo(
    () => user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U",
    [user],
  );
  const userName = user?.user_metadata?.full_name || "Usuário";
  const userEmail = user?.email || "";

  return (
    <SidebarProvider>
      <div className="flex w-full min-h-screen bg-surface">
        {/* Sidebar lateral - só desktop */}
        <div className="hidden lg:block">
          <AppSidebar />
        </div>

        <SidebarInset className="flex flex-col bg-surface overflow-hidden">
          {/* Header desktop */}
          <header className="hidden lg:flex h-14 items-center px-4 gap-2 border-b border-ink-200">
            <SidebarTrigger className="-ml-2" />
          </header>

          {/* Conteúdo principal */}
          <main className="flex-1 pb-24 lg:pb-0">{children}</main>

          {/* Bottom nav - só mobile/tablet */}
          <nav
            className="lg:hidden fixed bottom-6 left-6 right-6 z-30 rounded-2xl border border-ink-200 bg-surface/90 backdrop-blur-md shadow-e2 supports-[backdrop-filter]:bg-surface/60"
            aria-label="Navegação principal"
          >
            <ul className="mx-auto flex items-center justify-between px-2 py-2">
              {[...NAV_ITEMS, MORE_ITEM].map(({ label, to, icon: Icon, key }) => {
                const isMore = key === "more";
                const isActive = isMore ? isMoreOpen : pathname.startsWith(to);

                return (
                  <li key={key ?? to} className="flex flex-1 justify-center">
                    {isMore ? (
                      <button
                        type="button"
                        aria-label={label}
                        className={cn(
                          "relative flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition-all duration-200",
                          isActive
                            ? "bg-brand-50 text-brand-600"
                            : "text-ink-400 hover:text-ink-600 hover:bg-ink-50"
                        )}
                        onClick={() => setIsMoreOpen(true)}
                      >
                        <span className="relative">
                          <Icon className="h-5 w-5" strokeWidth={2.5} />
                        </span>
                        {isActive && <span>{label}</span>}
                      </button>
                    ) : (
                      <Link
                        href={to}
                        aria-label={label}
                        className={cn(
                          "relative flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition-all duration-200",
                          isActive
                            ? "bg-brand-50 text-brand-600"
                            : "text-ink-400 hover:text-ink-600 hover:bg-ink-50"
                        )}
                      >
                        <span className="relative">
                          <Icon
                            className="h-5 w-5"
                            strokeWidth={2.5}
                          />
                        </span>
                        {isActive && <span>{label}</span>}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <Drawer open={isMoreOpen} onOpenChange={setIsMoreOpen}>
            <DrawerContent className="pb-6">
              <DrawerHeader className="pb-1">
                <DrawerTitle>Conta</DrawerTitle>
              </DrawerHeader>
              <div className="px-4 space-y-4">
                <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-surface px-3 py-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-600">
                    {userInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900 truncate">{userName}</p>
                    <p className="text-xs text-ink-500 truncate">{userEmail}</p>
                  </div>
                </div>
                <div className="flex flex-col overflow-hidden rounded-xl border border-ink-200">
                  <Link
                    href="/profile"
                    className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-ink-800 hover:bg-ink-50"
                    onClick={() => setIsMoreOpen(false)}
                  >
                    <UserRound className="h-4 w-4" />
                    Perfil
                  </Link>
                  <Link
                    href="/settings"
                    className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-ink-800 hover:bg-ink-50"
                    onClick={() => setIsMoreOpen(false)}
                  >
                    <Settings className="h-4 w-4" />
                    Configurações
                  </Link>
                  <button
                    type="button"
                    className="flex items-center gap-3 px-3 py-3 text-left text-sm font-medium text-destructive hover:bg-ink-50"
                    onClick={async () => {
                      setIsMoreOpen(false);
                      await handleLogout();
                    }}
                    disabled={isLoggingOut}
                  >
                    <LogOut className="h-4 w-4" />
                    {isLoggingOut ? "Saindo..." : "Sair"}
                  </button>
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

