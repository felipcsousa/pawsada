'use client';

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { OnboardingStatusProvider } from "@/contexts/OnboardingStatusContext";
import { PostHogProvider } from "@/components/providers/PostHogProvider";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AuthProvider>
          <PostHogProvider>
            <OnboardingStatusProvider>{children}</OnboardingStatusProvider>
          </PostHogProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
