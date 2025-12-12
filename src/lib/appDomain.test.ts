import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";

const originalEnv = { ...process.env };

const reloadModule = async () => {
  jest.resetModules();
  return import("./appDomain");
};

describe("appDomain env resolution", () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("builds app URLs using process env origin", async () => {
    process.env.NEXT_PUBLIC_APP_ORIGIN = "https://app.example.com";
    const mod = await reloadModule();
    expect(mod.buildAppUrl("/today")).toBe("https://app.example.com/today");
  });

  it("marks app host as configured when origin is present", async () => {
    process.env.NEXT_PUBLIC_APP_ORIGIN = "https://app.example.com";
    const mod = await reloadModule();
    expect(mod.isAppHostConfigured).toBe(true);
  });
});
