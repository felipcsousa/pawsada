import robots from "../robots";

describe("robots.ts", () => {
  it("returns a valid robots configuration", () => {
    const config = robots();
    expect(config.rules).toBeDefined();
    expect(config.rules).toHaveLength(2);
  });

  it("disallows app-area paths and allows public paths", () => {
    const config = robots();
    const rules = config.rules as Array<{ userAgent: string; allow?: string[]; disallow?: string[] }>;

    const mainRule = rules.find((r) => r.userAgent === "*");
    expect(mainRule).toBeDefined();
    expect(mainRule!.disallow).toEqual(
      expect.arrayContaining(["/today", "/calendar", "/reservations", "/settings", "/public-page", "/onboarding"])
    );
    expect(mainRule!.allow).toEqual(
      expect.arrayContaining(["/"])
    );
  });

  it("includes a sitemap reference", () => {
    const config = robots();
    expect(config.sitemap).toContain("/sitemap.xml");
  });
});
