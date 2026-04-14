import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";

// Mock environment variables for Supabase
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
process.env.SUPABASE_URL = "https://example.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN = "test-ph-key";
process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://us.posthog.com";
process.env.POSTHOG_PROJECT_URL = "https://us.posthog.com/project/123";

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

// Mock ResizeObserver which is not implemented in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

Object.defineProperty(window, "location", {
  writable: true,
  value: {
    ...window.location,
    assign: jest.fn(),
    replace: jest.fn(),
  },
});
