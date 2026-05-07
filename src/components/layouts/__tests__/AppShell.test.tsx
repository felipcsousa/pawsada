import React from "react";
import { render, screen } from "@testing-library/react";
import { AppShell } from "../AppShell";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { useUserMeta } from "@/hooks/useUserMeta";

jest.mock("@/hooks/useOnboardingStatus");
jest.mock("@/hooks/useUserMeta");
jest.mock("next/navigation", () => ({
  usePathname: () => "/today",
}));

jest.mock("@/components/ui/sidebar", () => ({
  SidebarProvider: ({ children }: { children: React.ReactNode }) => <div data-testid="sidebar-provider">{children}</div>,
  SidebarTrigger: () => <button data-testid="sidebar-trigger" />,
  SidebarInset: ({ children }: { children: React.ReactNode }) => <div data-testid="sidebar-inset">{children}</div>,
}));

jest.mock("@/components/ui/drawer", () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("../AppSidebar", () => ({
  AppSidebar: () => <div data-testid="app-sidebar" />,
}));

jest.mock("../UserMenuItems", () => ({
  UserMenuItems: () => <div data-testid="user-menu-items" />,
}));

describe("AppShell loading state", () => {
  beforeEach(() => {
    (useUserMeta as jest.Mock).mockReturnValue({
      user: { id: "user-1" },
      userInitial: "T",
      userName: "Test User",
      userEmail: "test@example.com",
    });
  });

  it("renders skeleton layout instead of spinner-only screen when onboarding is loading", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: true,
      isRefreshing: false,
    });

    const { container } = render(<AppShell>Content</AppShell>);

    // Should NOT render a spinner (the old pattern)
    const spinners = container.querySelectorAll(".animate-spin");
    expect(spinners.length).toBe(0);

    // Should not be a blank centered screen
    expect(container.querySelector(".items-center.justify-center")).toBeNull();
  });

  it("mirrors desktop sidebar skeleton in loading state", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: true,
      isRefreshing: false,
    });

    const { container } = render(<AppShell>Content</AppShell>);

    // Desktop sidebar skeleton area (hidden on mobile, visible lg+)
    const sidebarSkeleton = container.querySelector(".hidden.lg\\:flex");
    expect(sidebarSkeleton).toBeInTheDocument();
  });

  it("mirrors main content area in loading state", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: true,
      isRefreshing: false,
    });

    const { container } = render(<AppShell>Content</AppShell>);

    // Main content area should exist alongside sidebar
    const mainContent = container.querySelector(".flex-1.flex.flex-col");
    expect(mainContent).toBeInTheDocument();
  });

  it("mirrors mobile bottom-nav placeholder in loading state", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: true,
      isRefreshing: false,
    });

    const { container } = render(<AppShell>Content</AppShell>);

    // Mobile bottom-nav skeleton (hidden on desktop, visible on mobile)
    const bottomNavSkeleton = container.querySelector("[data-testid='loading-bottom-nav']");
    expect(bottomNavSkeleton).toBeInTheDocument();
    // Should be lg:hidden like the real bottom nav
    expect(bottomNavSkeleton?.className).toContain("lg:hidden");
  });

  it("renders normal shell when onboarding is loaded", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: false,
      isRefreshing: false,
    });

    render(<AppShell>Content</AppShell>);

    expect(screen.getByTestId("sidebar-provider")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-inset")).toBeInTheDocument();
    expect(screen.getByTestId("app-sidebar")).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("renders mobile bottom nav with aria-label in loaded shell", () => {
    (useOnboardingStatus as jest.Mock).mockReturnValue({
      loading: false,
      isRefreshing: false,
    });

    const { container } = render(<AppShell>Content</AppShell>);

    const bottomNav = container.querySelector("nav[aria-label='Navegação principal']");
    expect(bottomNav).toBeInTheDocument();
    expect(bottomNav?.className).toContain("lg:hidden");
  });
});
