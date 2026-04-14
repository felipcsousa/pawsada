import posthog from "posthog-js";

export type FunnelEvent =
  | "signup_started"
  | "signup_completed"
  | "onboarding_step_1"
  | "onboarding_step_2"
  | "onboarding_step_3"
  | "onboarding_step_4"
  | "first_pet_created"
  | "first_reservation_created"
  | "first_payment_received";

export type ProductEvent =
  | "feature_used"
  | "time_spent"
  | "error_occurred"
  | "page_view"
  | "session_started"
  | "session_ended"
  | "click"
  | "quick_checkin_opened"
  | "quick_checkin_completed"
  | "quick_checkin_failed"
  | "help_proactive_shown"
  | "help_proactive_clicked"
  | "help_proactive_error"
  | "help_widget_opened"
  | "help_widget_closed"
  | "help_tab_selected"
  | "help_faq_opened"
  | "support_ticket_submitted"
  | "support_ticket_error";

export type AnalyticsEventName = FunnelEvent | ProductEvent;

interface EventProperties {
  [key: string]: string | number | boolean | null | undefined;
}

function isPostHogReady(): boolean {
  return typeof window !== "undefined" && posthog.__loaded;
}

export const Analytics = {
  track(eventName: AnalyticsEventName, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture(eventName, properties || {});
  },

  pageView(pageName?: string, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture("$pageview", {
      page: pageName || (typeof window !== "undefined" ? window.location.pathname : ""),
      title: typeof document !== "undefined" ? document.title : undefined,
      ...properties,
    });
  },

  featureUsed(featureName: string, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture("feature_used", {
      feature_name: featureName,
      ...properties,
    });
  },

  error(errorType: string, errorMessage?: string, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture("error_occurred", {
      error_type: errorType,
      error_message: errorMessage,
      ...properties,
    });
  },

  timeSpent(page: string, seconds: number, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture("time_spent", {
      page,
      duration_seconds: seconds,
      ...properties,
    });
  },

  onboardingStep(step: 1 | 2 | 3 | 4, properties?: EventProperties) {
    this.track(`onboarding_step_${step}` as FunnelEvent, properties);
  },

  signupStarted(properties?: EventProperties) {
    this.track("signup_started", properties);
  },

  signupCompleted(properties?: EventProperties) {
    this.track("signup_completed", properties);
  },

  firstPetCreated(properties?: EventProperties) {
    this.track("first_pet_created", properties);
  },

  firstReservationCreated(properties?: EventProperties) {
    this.track("first_reservation_created", properties);
  },

  firstPaymentReceived(properties?: EventProperties) {
    this.track("first_payment_received", properties);
  },

  async submitNps(_score: number, _feedback?: string, _context?: string) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[Analytics] submitNps is deprecated. Use PostHog surveys instead.");
    }
  },

  flush() {},
  flushSync() {},

  init() {
    if (!isPostHogReady()) return;
    this.pageView();

    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      Analytics.pageView();
    };

    history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      Analytics.pageView();
    };

    window.addEventListener("popstate", () => {
      this.pageView();
    });

    window.addEventListener("beforeunload", () => {
      this.flushSync();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.flushSync();
      }
    });

    window.addEventListener("error", (event) => {
      this.error("javascript_error", event.message, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    window.addEventListener("unhandledrejection", (event) => {
      this.error(
        "unhandled_promise_rejection",
        event.reason?.message || String(event.reason),
      );
    });
  },
};

export function useAnalyticsTimer(page: string) {
  const startTime = Date.now();
  return () => {
    const duration = Math.round((Date.now() - startTime) / 1000);
    Analytics.timeSpent(page, duration);
  };
}

export function useFeatureTracking(featureName: string) {
  return {
    track: (action: string, properties?: EventProperties) => {
      Analytics.featureUsed(featureName, { action, ...properties });
    },
  };
}

export default Analytics;
