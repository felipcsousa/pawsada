/**
 * Regression test: the <Toaster /> must be mounted exactly once in the
 * Providers tree. Multiple instances cause duplicate toasts and z-index
 * conflicts (z-50 toast layer).
 */

import React from "react";
import { render } from "@testing-library/react";

// Mock next-themes (used by Toaster)
jest.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light" }),
}));

// Mock @tanstack/react-query
jest.mock("@tanstack/react-query", () => ({
  QueryClient: jest.fn().mockImplementation(() => ({})),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="query-client-provider">{children}</div>
  ),
}));

// Mock auth/onboarding contexts
jest.mock("@/contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="auth-provider">{children}</div>
  ),
}));

jest.mock("@/contexts/OnboardingStatusContext", () => ({
  OnboardingStatusProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="onboarding-status-provider">{children}</div>
  ),
}));

jest.mock("@/components/providers/PostHogProvider", () => ({
  PostHogProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="posthog-provider">{children}</div>
  ),
}));

// Mock @/components/ui/tooltip
jest.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="tooltip-provider">{children}</div>
  ),
}));

// Mock sonner Toaster with a unique test marker
jest.mock("@/components/ui/sonner", () => {
  const MockToaster = () => <div data-testid="sonner-toaster" />;
  return { Toaster: MockToaster };
});

import { Providers } from "../providers";

describe("Providers layout", () => {
  it("mounts exactly one Toaster instance", () => {
    const { container } = render(
      <Providers>
        <div data-testid="child" />
      </Providers>
    );

    const toasters = container.querySelectorAll('[data-testid="sonner-toaster"]');
    expect(toasters.length).toBe(1);
  });
});
