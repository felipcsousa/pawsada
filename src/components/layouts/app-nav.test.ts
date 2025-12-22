import { CalendarDays, ClipboardList, LayoutDashboard, Users } from "lucide-react";
import { APP_NAV_ITEMS, splitMobileNavItems, type AppNavItem } from "./app-nav";

const mockNavItems: AppNavItem[] = [
  { id: "today", label: "Hoje", href: "/today", icon: LayoutDashboard },
  { id: "calendar", label: "Calendário", href: "/calendar", icon: CalendarDays },
  { id: "reservations", label: "Reservas", href: "/reservations", icon: ClipboardList },
  { id: "clients", label: "Clientes", href: "/clients", icon: Users },
  { id: "reports", label: "Relatórios", href: "/reports", icon: Users, showInMobile: true },
];

describe("splitMobileNavItems", () => {
  it("retorna itens fixos limitados e excedentes no drawer", () => {
    const { pinned, overflow } = splitMobileNavItems(mockNavItems, 4);

    expect(pinned).toHaveLength(4);
    expect(pinned.map((item) => item.id)).toEqual(["today", "calendar", "reservations", "clients"]);
    expect(overflow).toHaveLength(1);
    expect(overflow[0]?.id).toBe("reports");
  });

  it("ignora itens marcados como indisponíveis no mobile", () => {
    const items: AppNavItem[] = [
      ...mockNavItems.slice(0, 2),
      { id: "desktop-only", label: "Desktop", href: "/desktop", icon: Users, showInMobile: false },
    ];
    const { pinned, overflow } = splitMobileNavItems(items, 4);

    expect(pinned).toHaveLength(2);
    expect(overflow).toHaveLength(0);
    expect(pinned.map((item) => item.id)).toEqual(["today", "calendar"]);
  });

  it("usa configuração oficial por padrão", () => {
    const { pinned } = splitMobileNavItems();
    expect(pinned.map((item) => item.id)).toEqual(APP_NAV_ITEMS.map((item) => item.id).slice(0, 4));
  });
});
