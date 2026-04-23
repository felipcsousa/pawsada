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

describe("getSafeRedirectPath", () => {
  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns normalized path for valid app path", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    expect(getSafeRedirectPath("/today")).toBe("/today");
  });

  it("rejects /admin paths as invalid", async () => {
    const { getSafeRedirectPath, isAppAreaPath, isProtectedPath } = await reloadModule();
    expect(getSafeRedirectPath("/admin/analytics")).toBe("/today");
    expect(isAppAreaPath("/admin/analytics")).toBe(false);
    expect(isProtectedPath("/admin/analytics")).toBe(false);
  });

  it("returns fallback for invalid paths", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    // /invalid is not in APP_AREA_PREFIXES
    expect(getSafeRedirectPath("/invalid")).toBe("/today");
  });

  it("blocks javascript: protocol even if path looks valid", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    // javascript:/app/alert(1) -> currently vulnerable, might return /alert(1)
    // We expect it to return fallback (/today) after fix
    expect(getSafeRedirectPath("javascript:/app/alert(1)")).toBe("/today");
  });

  it("blocks data: protocol", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    expect(getSafeRedirectPath("data:text/html,<script>alert(1)</script>")).toBe("/today");
  });

  it("blocks file: protocol", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    expect(getSafeRedirectPath("file:///etc/passwd")).toBe("/today");
  });

  it("blocks protocol-relative URLs", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    expect(getSafeRedirectPath("//evil.com/app")).toBe("/today");
    expect(getSafeRedirectPath("\\\\evil.com/app")).toBe("/today");
    expect(getSafeRedirectPath("/\\evil.com/app")).toBe("/today");
    expect(getSafeRedirectPath("///evil.com/app")).toBe("/today");
  });

  it("collapses consecutive slashes to prevent bypasses", async () => {
    const { getSafeRedirectPath } = await reloadModule();
    // This is valid but has extra slashes
    expect(getSafeRedirectPath("/app//something")).toBe("/something");
  });
});
