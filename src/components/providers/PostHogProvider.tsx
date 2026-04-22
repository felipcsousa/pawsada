"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useAuth } from "@/hooks/useAuth";
import { getBrowserPublicRuntimeConfig } from "@/lib/publicRuntimeConfig";
import { Analytics } from "@/domains/platform/analytics";

const { posthogHost, posthogProjectToken } = getBrowserPublicRuntimeConfig();

if (
  typeof window !== "undefined" &&
  posthogProjectToken &&
  posthogHost
) {
  posthog.init(posthogProjectToken, {
    api_host: posthogHost,
    // Use PostHog's built-in SPA pageview tracking via the History API.
    // This automatically captures $pageview on pushState, replaceState,
    // and popstate — no manual history monkey-patching needed.
    capture_pageview: "history_change",
    capture_pageleave: true,
  });

  // Register global error listeners once after PostHog init.
  Analytics.initGlobalListeners();
}

function IdentitySync() {
  const { user } = useAuth();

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
