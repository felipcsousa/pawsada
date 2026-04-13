import fs from "fs";
import path from "path";

const layoutPath = path.join(__dirname, "..", "layout.tsx");
const layoutContent = fs.readFileSync(layoutPath, "utf-8");

describe("Root layout metadata", () => {
  it("includes metadataBase", () => {
    expect(layoutContent).toMatch(/metadataBase:\s*new\s+URL/);
    expect(layoutContent).toMatch(/NEXT_PUBLIC_APP_ORIGIN/);
  });

  it("includes openGraph defaults", () => {
    expect(layoutContent).toMatch(/openGraph:\s*\{/);
    expect(layoutContent).toMatch(/locale:\s*["']pt_BR["']/);
    expect(layoutContent).toMatch(/type:\s*["']website["']/);
    expect(layoutContent).toMatch(/siteName:\s*["']Pawsada["']/);
  });

  it("includes Twitter card defaults", () => {
    expect(layoutContent).toMatch(/twitter:\s*\{/);
    expect(layoutContent).toMatch(/card:\s*["']summary_large_image["']/);
  });
});
