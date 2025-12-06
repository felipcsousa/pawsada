import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, CalendarDays, Inbox, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { title: "Hoje", url: "/today", icon: LayoutDashboard },
  { title: "Calendário", url: "/calendar", icon: CalendarDays },
  { title: "Inbox", url: "/inbox", icon: Inbox, hasBadge: true },
  { title: "Página pública", url: "/public-page", icon: LayoutDashboard },
  { title: "Perfil", url: "/profile", icon: UserRound },
];

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <div className="border-b border-sidebar-border p-4">
        <h2 className="font-semibold text-lg text-sidebar-foreground">PetHotel</h2>
      </div>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className={({ isActive }) =>
                        cn(
                          isActive &&
                            "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                      {item.hasBadge && (
                        <span className="ml-auto h-2 w-2 rounded-full bg-danger" />
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
