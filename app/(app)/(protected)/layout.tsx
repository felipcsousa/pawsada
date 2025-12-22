'use client';

import type { ReactNode } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OnboardingExperienceProvider } from "@/contexts/OnboardingExperienceContext";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <OnboardingExperienceProvider>
        <AppShell>{children}</AppShell>
      </OnboardingExperienceProvider>
    </RequireAuth>
  );
}
