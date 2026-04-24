import { Analytics } from "../analytics";

// Mock posthog-js so isPostHogReady returns true in tests
jest.mock("posthog-js", () => ({
  __loaded: true,
  capture: jest.fn(),
}));

const posthog = jest.requireMock("posthog-js");

describe("Analytics", () => {
  afterEach(() => {
    // Clean up global listeners between tests
    if (Analytics._errorHandler) {
      window.removeEventListener("error", Analytics._errorHandler);
    }
    if (Analytics._rejectionHandler) {
      window.removeEventListener("unhandledrejection", Analytics._rejectionHandler);
    }
    Analytics._errorHandler = null;
    Analytics._rejectionHandler = null;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("track", () => {
    it("captures an event via posthog", () => {
      Analytics.track("quick_checkin_opened");
      expect(posthog.capture).toHaveBeenCalledWith("quick_checkin_opened", {});
    });

    it("passes properties as snake_case payload", () => {
      Analytics.track("quick_checkin_completed", { reservation_id: "abc" });
      expect(posthog.capture).toHaveBeenCalledWith("quick_checkin_completed", {
        reservation_id: "abc",
      });
    });
  });

  describe("error", () => {
    it("captures error_occurred with error_type (no PII)", () => {
      Analytics.error("javascript_error", {
        filename: "app.js",
        lineno: 42,
      });
      expect(posthog.capture).toHaveBeenCalledWith("error_occurred", {
        error_type: "javascript_error",
        filename: "app.js",
        lineno: 42,
      });
    });
  });

  describe("initGlobalListeners", () => {
    it("registers error and unhandledrejection listeners", () => {
      const addSpy = jest.spyOn(window, "addEventListener");
      Analytics.initGlobalListeners();

      const types = addSpy.mock.calls.map((call) => call[0]);
      expect(types).toContain("error");
      expect(types).toContain("unhandledrejection");

      addSpy.mockRestore();
    });

    it("removes previous handlers on re-init (idempotent)", () => {
      const addSpy = jest.spyOn(window, "addEventListener");
      const removeSpy = jest.spyOn(window, "removeEventListener");

      Analytics.initGlobalListeners();
      const firstError = Analytics._errorHandler;
      const firstRejection = Analytics._rejectionHandler;

      Analytics.initGlobalListeners();
      const secondError = Analytics._errorHandler;
      const secondRejection = Analytics._rejectionHandler;

      // Old handlers were removed
      expect(removeSpy).toHaveBeenCalledWith("error", firstError);
      expect(removeSpy).toHaveBeenCalledWith("unhandledrejection", firstRejection);

      // New handlers are different instances
      expect(firstError).not.toBe(secondError);
      expect(firstRejection).not.toBe(secondRejection);

      addSpy.mockRestore();
      removeSpy.mockRestore();
    });

    it("does not fire duplicate events after re-init", () => {
      Analytics.initGlobalListeners();

      // Re-init (simulating HMR)
      Analytics.initGlobalListeners();

      // Fire a single error event
      posthog.capture.mockClear();
      const errorEvent = new ErrorEvent("error", {
        filename: "test.js",
        lineno: 10,
        colno: 5,
      });
      window.dispatchEvent(errorEvent);

      // Should only be captured once, not twice
      expect(posthog.capture).toHaveBeenCalledTimes(1);
      expect(posthog.capture).toHaveBeenCalledWith("error_occurred", {
        error_type: "javascript_error",
        filename: "test.js",
        lineno: 10,
        colno: 5,
      });
    });

    it("captures unhandledrejection with error name only (no PII)", () => {
      Analytics.initGlobalListeners();

      posthog.capture.mockClear();

      const handler = Analytics._rejectionHandler!;
      const reason = new TypeError("some sensitive info");
      handler({
        reason,
        preventDefault: jest.fn(),
      } as unknown as PromiseRejectionEvent);

      expect(posthog.capture).toHaveBeenCalledWith("error_occurred", {
        error_type: "unhandled_promise_rejection",
        rejection_type: "TypeError",
      });

      // Ensure raw message is NOT in payload
      const call = posthog.capture.mock.calls[0][1] as Record<string, unknown>;
      expect(call).not.toHaveProperty("error_message");
      expect(JSON.stringify(call)).not.toContain("some sensitive info");
    });
  });

  describe("funnel helpers", () => {
    it("onboardingStep uses onboarding_step_viewed event", () => {
      Analytics.onboardingStep(2, { hotel_id: "h1" });
      expect(posthog.capture).toHaveBeenCalledWith("onboarding_step_viewed", {
        step: 2,
        hotel_id: "h1",
      });
    });
  });
});
