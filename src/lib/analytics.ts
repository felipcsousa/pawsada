type AnalyticsPayload = Record<string, unknown>;

type AnalyticsClient = {
  track?: (event: string, payload?: AnalyticsPayload) => void;
};

type PosthogClient = {
  capture?: (event: string, payload?: AnalyticsPayload) => void;
};

type PlausibleClient = (event: string, options?: { props?: AnalyticsPayload }) => void;

type GtagClient = (command: string, event: string, payload?: AnalyticsPayload) => void;

export function trackEvent(event: string, payload?: AnalyticsPayload) {
  if (typeof window === "undefined") return;
  const anyWindow = window as unknown as {
    analytics?: AnalyticsClient;
    posthog?: PosthogClient;
    plausible?: PlausibleClient;
    gtag?: GtagClient;
  };

  if (typeof anyWindow.analytics?.track === "function") {
    anyWindow.analytics.track(event, payload);
    return;
  }

  if (typeof anyWindow.posthog?.capture === "function") {
    anyWindow.posthog.capture(event, payload);
    return;
  }

  if (typeof anyWindow.plausible === "function") {
    anyWindow.plausible(event, { props: payload });
    return;
  }

  if (typeof anyWindow.gtag === "function") {
    anyWindow.gtag("event", event, payload);
  }
}
