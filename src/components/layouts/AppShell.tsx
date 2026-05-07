'use client';

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, MoreHorizontal, Settings, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./AppSidebar";
import { UserMenuItems } from "./UserMenuItems";
import { useUserMeta } from "@/hooks/useUserMeta";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { APP_NAV_ITEMS, splitMobileNavItems } from "@/components/layouts/app-nav";
type AppShellProps = {
  children?: ReactNode;
};

export const AppShell = ({ children }: AppShellProps) => {
  const pathname = usePathname();
  const { userInitial, userName, userEmail } = useUserMeta();
  const {
    loading: onboardingLoading,
    isRefreshing: onboardingRefreshing,
  } = useOnboardingStatus();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const { pinned: mobilePinnedNavItems, overflow: overflowMobileNavItems } = splitMobileNavItems(APP_NAV_ITEMS);



  // Show skeleton layout while checking onboarding status
  if (onboardingLoading) {
    return (
      <div className="flex w-full min-h-screen bg-surface">
        {/* Sidebar skeleton (desktop) */}
        <div className="hidden lg:flex w-64 flex-col gap-6 border-r border-ink-200 p-4">
          <Skeleton className="h-8 w-32 rounded-full" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
          <div className="mt-auto">
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
        {/* Main content skeleton */}
        <div className="flex-1 flex flex-col">
          <div className="hidden lg:flex h-14 items-center px-4 gap-2 border-b border-ink-200">
            <Skeleton className="h-8 w-8 rounded" />
            <Skeleton className="h-5 w-40 rounded-full" />
          </div>
          <div className="flex-1 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-8 w-48 rounded-full" />
              <Skeleton className="h-10 w-28 rounded-full" />
            </div>
            <Skeleton className="h-48 w-full rounded-2xl" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))}
            </div>
          </div>
          {/* Bottom-nav skeleton (mobile/tablet only) */}
          <div
            data-testid="loading-bottom-nav"
            className="lg:hidden fixed bottom-6 left-6 right-6 z-40 rounded-2xl border border-ink-200 bg-surface/90 backdrop-blur-md shadow-e2"
          >
            <div className="flex items-center justify-between px-2 py-2">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="mx-auto h-11 w-11 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex w-full min-h-screen bg-surface">
        {onboardingRefreshing && (
          <div className="pointer-events-none fixed inset-x-0 top-0 z-40">
            <div className="h-0.5 w-full animate-pulse bg-brand-400" />
          </div>
        )}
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
            className="lg:hidden fixed bottom-6 left-6 right-6 z-40 rounded-2xl border border-ink-200 bg-surface/90 backdrop-blur-md shadow-e2 supports-[backdrop-filter]:bg-surface/60"
            aria-label="Navegação principal"
          >
            <ul className="mx-auto flex items-center justify-between px-2 py-2">
              {mobilePinnedNavItems.map(({ id, label, href, icon: Icon }) => {
                const isActive = pathname.startsWith(href);

                return (
                  <li key={id} className="flex flex-1 justify-center">
                    <Link
                      href={href}
                      aria-label={label}
                      className={cn(
                        "relative flex flex-col items-center gap-1 rounded-xl px-3 py-2.5 min-h-11 min-w-11 text-[10px] font-medium transition-all duration-200",
                        isActive ? "bg-brand-50 text-brand-600" : "text-ink-400 hover:text-ink-600 hover:bg-ink-50"
                      )}
                    >
                      <span className="relative">
                        <Icon className="h-5 w-5" strokeWidth={2.5} />
                      </span>
                      {isActive && <span>{label}</span>}
                    </Link>
                  </li>
                );
              })}

              <li className="flex flex-1 justify-center">
                <button
                  type="button"
                  aria-expanded={isMoreOpen}
                  aria-label="Mais"
                  className={cn(
                    "relative flex flex-col items-center gap-1 rounded-xl px-3 py-2.5 min-h-11 min-w-11 text-[10px] font-medium transition-all duration-200",
                    isMoreOpen ? "bg-brand-50 text-brand-600" : "text-ink-400 hover:text-ink-600 hover:bg-ink-50"
                  )}
                  onClick={() => setIsMoreOpen(true)}
                >
                  <span className="relative">
                    <MoreHorizontal className="h-5 w-5" strokeWidth={2.5} />
                  </span>
                  {isMoreOpen && <span>Mais</span>}
                </button>
              </li>
            </ul>
          </nav>

          <Drawer open={isMoreOpen} onOpenChange={setIsMoreOpen}>
            <DrawerContent className="pb-6">
              <DrawerHeader className="pb-1">
                <DrawerTitle>Conta</DrawerTitle>
              </DrawerHeader>
              <div className="px-4 space-y-4">
                {overflowMobileNavItems.length > 0 && (
                  <div className="flex flex-col overflow-hidden rounded-xl border border-ink-200">
                    <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Navegação</p>
                    {overflowMobileNavItems.map(({ id, label, href, icon: Icon }) => (
                      <Link
                        key={id}
                        href={href}
                        className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-ink-800 hover:bg-ink-50"
                        onClick={() => setIsMoreOpen(false)}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </Link>
                    ))}
                  </div>
                )}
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
                  <UserMenuItems onItemClick={() => setIsMoreOpen(false)} variant="drawer" />
                </div>
              </div>
            </DrawerContent>
          </Drawer>

        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};
