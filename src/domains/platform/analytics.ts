import posthog from "posthog-js";

// ── Event taxonomy ────────────────────────────────────────────────────
// Naming convention: <domain>_<noun>_<past_tense_verb>
// e.g.  quick_checkin_opened,  help_widget_opened,  onboarding_step_completed
// All property keys MUST be snake_case.
// Avoid free-text / PII in payloads (names, emails, full messages).

export type FunnelEvent =
  | "signup_started"
  | "signup_completed"
  | "onboarding_step_viewed"
  | "onboarding_completed"
  | "first_pet_created"
  | "first_reservation_created"
  | "first_payment_received";

export type ProductEvent =
  | "quick_checkin_opened"
  | "quick_checkin_completed"
  | "quick_checkin_failed"
  | "quick_checkin_search_performed"
  | "quick_checkin_reservation_selected"
  | "help_proactive_shown"
  | "help_proactive_clicked"
  | "help_proactive_error"
  | "help_widget_opened"
  | "help_widget_closed"
  | "help_tab_selected"
  | "help_faq_opened"
  | "support_external_opened"
  | "support_ticket_submitted"
  | "support_ticket_error"
  | "error_occurred";

export type AnalyticsEventName = FunnelEvent | ProductEvent;

export interface EventProperties {
  [key: string]: string | number | boolean | null | undefined;
}

// ── Helpers ───────────────────────────────────────────────────────────

function isPostHogReady(): boolean {
  return typeof window !== "undefined" && posthog.__loaded;
}

// ── Core API ──────────────────────────────────────────────────────────

export const Analytics = {
  /**
   * Capture a typed custom event.
   * Prefer specific helper methods (onboardingStep, quickCheckin*, etc.)
   * for domain actions — use `track` only when no helper exists yet.
   */
  track(eventName: AnalyticsEventName, properties?: EventProperties) {
    if (!isPostHogReady()) return;
    posthog.capture(eventName, properties ?? {});
  },

  // ── Funnel helpers ────────────────────────────────────────────────

  onboardingStep(step: 1 | 2 | 3 | 4, properties?: EventProperties) {
    this.track("onboarding_step_viewed", {
      step,
      ...properties,
    });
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

  // ── Error tracking ────────────────────────────────────────────────
  // Do NOT include raw error messages (PII risk) — use stable error
  // codes / types and optional non-PII context (filename, lineno).

  error(
    errorType: string,
    properties?: {
      filename?: string;
      lineno?: number;
      colno?: number;
    } & EventProperties,
  ) {
    if (!isPostHogReady()) return;
    posthog.capture("error_occurred", {
      error_type: errorType,
      ...properties,
    });
  },

  // ── Global error listeners ────────────────────────────────────────
  // Call once at app bootstrap.  Pageview handling is managed
  // natively by PostHog via capture_pageview: "history_change".
  // Idempotent: repeated calls remove previous listeners before
  // registering new ones — safe under HMR / Fast Refresh.

  _errorHandler: null as ((event: ErrorEvent) => void) | null,
  _rejectionHandler: null as ((event: PromiseRejectionEvent) => void) | null,

  initGlobalListeners() {
    if (typeof window === "undefined") return;

    // Tear down any previous listeners (HMR / module re-eval).
    if (this._errorHandler) {
      window.removeEventListener("error", this._errorHandler);
    }
    if (this._rejectionHandler) {
      window.removeEventListener("unhandledrejection", this._rejectionHandler);
    }

    this._errorHandler = (event: ErrorEvent) => {
      this.error("javascript_error", {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    this._rejectionHandler = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error ? event.reason.name : "Unknown";
      this.error("unhandled_promise_rejection", {
        rejection_type: reason,
      });
    };

    window.addEventListener("error", this._errorHandler);
    window.addEventListener("unhandledrejection", this._rejectionHandler);
  },

  // ── Deprecated / removed ──────────────────────────────────────────
  // pageView() — removed; PostHog handles SPA pageviews natively.
  // featureUsed() — removed; use specific event names instead.
  // timeSpent() — removed; use PostHog's built-in session duration.
  // submitNps() — removed; use PostHog surveys.
  // flush / flushSync — no-ops; PostHog SDK handles flush internally.
};

// ── Re-exported via barrel: @/domains/platform ────────────────────────
