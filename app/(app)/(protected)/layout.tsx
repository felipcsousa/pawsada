'use client';

import type { ReactNode } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { RequireAuth } from "@/components/auth/RequireAuth";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
