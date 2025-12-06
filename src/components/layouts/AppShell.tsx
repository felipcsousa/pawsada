import { cn } from "@/lib/utils";
import {
  CalendarDays,
  Inbox,
  LayoutDashboard,
  UserRound
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";

type AppShellProps = {
  children?: ReactNode;
};

const NAV_ITEMS = [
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
    label: "Inbox",
    to: "/inbox",
    icon: Inbox,
    hasBadge: true,
  },
  {
    label: "Página pública",
    to: "/public-page",
    icon: LayoutDashboard,
  },
  {
    label: "Perfil",
    to: "/profile",
    icon: UserRound,
  },
];

export const AppShell = ({ children }: AppShellProps) => {
  const location = useLocation();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        {/* Sidebar lateral - só desktop */}
        <AppSidebar />

        <div className="flex-1 flex flex-col bg-surface text-ink-900">
          {/* Header desktop */}
          <header className="hidden lg:flex h-14 border-b border-ink-200 items-center px-6 bg-surface">
            <SidebarTrigger className="-ml-2" />
          </header>

          {/* Conteúdo principal */}
          <main className="flex-1 pb-24 lg:pb-0">
            {children ?? <Outlet />}
          </main>

          {/* Bottom nav - só mobile/tablet */}
          <nav
            className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-ink-200/80 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80"
            aria-label="Navegação principal"
          >
            <ul className="mx-auto flex max-w-lg items-center justify-between px-6 py-3">
              {NAV_ITEMS.map(({ label, to, icon: Icon, hasBadge }) => {
                const isActive = location.pathname.startsWith(to);

                return (
                  <li key={to} className="flex flex-1 justify-center">
                    <NavLink
                      to={to}
                      aria-label={label}
                      className={({ isActive: navActive }) =>
                        cn(
                          "relative flex flex-col items-center gap-1 rounded-full px-3 py-2 text-xs font-medium transition-colors",
                          navActive || isActive
                            ? "text-brand-600"
                            : "text-ink-400 hover:text-ink-600"
                        )
                      }
                    >
                      <span className="relative">
                        <Icon
                          className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]"
                          strokeWidth={2.5}
                        />
                        {hasBadge && (
                          <span className="absolute -right-1 -top-1 inline-flex h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
                        )}
                      </span>
                      <span>{label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AppShell;
