import sitemap from "../sitemap";

const baseUrl = process.env.NEXT_PUBLIC_APP_ORIGIN || "https://pawsada.com";

describe("sitemap.ts", () => {
  it("includes the landing page", () => {
    const entries = sitemap();
    const landing = entries.find((e) => "url" in e && e.url === baseUrl);
    expect(landing).toBeDefined();
  });

  it("has lastModified on entries", () => {
    const entries = sitemap();
    const landing = entries.find((e) => "url" in e && e.url === baseUrl);
    expect(landing).toHaveProperty("lastModified");
  });

  it("does not include removed support status routes", () => {
    const entries = sitemap();

    expect(entries.some((e) => "url" in e && e.url === `${baseUrl}/status`)).toBe(
      false,
    );
  });
});
