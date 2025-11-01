import { cn } from "@/lib/utils";
import {
  CalendarDays,
  Inbox,
  LayoutDashboard,
  UserRound
} from "lucide-react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

type MobileAppShellProps = {
  children?: ReactNode;
};

const NAV_ITEMS = [
  {
    label: "Hoje",
    to: "/app/today",
    icon: LayoutDashboard,
  },
  {
    label: "Calendário",
    to: "/app/calendar",
    icon: CalendarDays,
  },
  {
    label: "Inbox",
    to: "/app/inbox",
    icon: Inbox,
    hasBadge: true,
  },
  {
    label: "Perfil",
    to: "/app/profile",
    icon: UserRound,
  },
];

export const MobileAppShell = ({ children }: MobileAppShellProps) => {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-surface text-ink-900">
      <div className="pb-24 sm:pb-0">
        {children ?? <Outlet />}
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200/80 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80"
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
  );
};

export default MobileAppShell;
