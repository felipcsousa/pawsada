'use client';

import { SettingsTabs } from "@/components/layouts/SettingsTabs";
import type { ReactNode } from "react";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="w-full">
      <SettingsTabs />
      <main className="mx-auto w-full max-w-5xl lg:max-w-6xl px-4 lg:px-8 py-6 lg:py-8">
        {children}
      </main>
    </div>
  );
}
