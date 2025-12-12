'use client';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutDashboard, CalendarDays, ClipboardList, Settings, UserRound, LogOut } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner, type HotelRecord } from "@/lib/supabase/hotels";
import { useLogout } from "@/hooks/useLogout";

const NAV_ITEMS = [
  { title: "Hoje", url: "/today", icon: LayoutDashboard },
  { title: "Calendário", url: "/calendar", icon: CalendarDays },
  { title: "Reservas", url: "/reservations", icon: ClipboardList },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { handleLogout, isLoggingOut } = useLogout();

  const { data: hotel } = useQuery<HotelRecord | null>({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const hotelName = hotel?.name || "Seu hotel";
  const planLabel = "Gratuito";

  const userInitial = useMemo(
    () => user?.user_metadata?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U",
    [user],
  );
  const userName = user?.user_metadata?.full_name || "Usuário";
  const userEmail = user?.email || "";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const onLogout = async () => {
    setIsUserMenuOpen(false);
    await handleLogout();
  };

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-brand-600 text-sidebar-primary-foreground">
                <LayoutDashboard className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{hotelName}</span>
                <span className="truncate text-xs">{planLabel}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {NAV_ITEMS.map((item) => (
              <SidebarMenuItem key={item.url}>
                <SidebarMenuButton asChild tooltip={item.title} isActive={pathname.startsWith(item.url)}>
                  <Link href={item.url}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="relative" ref={userMenuRef}>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                onClick={() => setIsUserMenuOpen((open) => !open)}
              >
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-foreground">
                  <span className="text-sm font-semibold">{userInitial}</span>
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{userName}</span>
                  <span className="truncate text-xs">{userEmail}</span>
                </div>
              </SidebarMenuButton>

              {isUserMenuOpen && (
                <div className="absolute bottom-16 left-2 right-2 z-20 overflow-hidden rounded-lg border border-sidebar-border bg-sidebar shadow-lg">
                  <nav className="flex flex-col text-sm">
                    <Link
                      href="/profile"
                      className="flex items-center gap-2 px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <UserRound className="size-4" />
                      <span>Perfil</span>
                    </Link>
                    <Link
                      href="/settings"
                      className="flex items-center gap-2 px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <Settings className="size-4" />
                      <span>Configurações</span>
                    </Link>
                    <button
                      type="button"
                      className="flex items-center gap-2 px-3 py-2 text-left text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      onClick={onLogout}
                      disabled={isLoggingOut}
                    >
                      <LogOut className="size-4" />
                      <span>{isLoggingOut ? "Saindo..." : "Sair"}</span>
                    </button>
                  </nav>
                </div>
              )}
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
