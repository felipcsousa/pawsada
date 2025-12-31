import type { LucideIcon } from "lucide-react";
import { CalendarDays, ClipboardList, LayoutDashboard, Users } from "lucide-react";

export type AppNavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  showInMobile?: boolean;
};

export const APP_NAV_ITEMS: AppNavItem[] = [
  {
    id: "today",
    label: "Hoje",
    href: "/today",
    icon: LayoutDashboard,
  },
  {
    id: "calendar",
    label: "Calendário",
    href: "/calendar",
    icon: CalendarDays,
  },
  {
    id: "reservations",
    label: "Reservas",
    href: "/reservations",
    icon: ClipboardList,
  },
  {
    id: "clients",
    label: "Clientes",
    href: "/clients",
    icon: Users,
  },
];

export const MOBILE_NAV_LIMIT = 4;

export const splitMobileNavItems = (items = APP_NAV_ITEMS, limit = MOBILE_NAV_LIMIT) => {
  const safeLimit = Math.max(limit, 0);
  const eligibleItems = items.filter((item) => item.showInMobile !== false);

  return {
    pinned: eligibleItems.slice(0, safeLimit),
    overflow: eligibleItems.slice(safeLimit),
  };
};
