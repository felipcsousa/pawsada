"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useAuth } from "@/hooks/useAuth";
import { getBrowserPublicRuntimeConfig } from "@/lib/publicRuntimeConfig";

const { posthogHost, posthogProjectToken } = getBrowserPublicRuntimeConfig();

if (
  typeof window !== "undefined" &&
  posthogProjectToken &&
  posthogHost
) {
  posthog.init(posthogProjectToken, {
    api_host: posthogHost,
    capture_pageview: false,
    capture_pageleave: true,
  });
}

function IdentitySync() {
  const { user, session } = useAuth();

  useEffect(() => {
    if (!posthog.__loaded) return;

    if (user) {
      posthog.identify(user.id, {
        email: user.email ?? undefined,
        name: user.user_metadata?.full_name ?? undefined,
      });
    } else {
      posthog.reset();
    }
  }, [user]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <IdentitySync />
      {children}
    </PHProvider>
  );
}
