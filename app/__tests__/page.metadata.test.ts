import * as fs from "fs";
import * as path from "path";

const pagePath = path.join(__dirname, "..", "page.tsx");
const content = fs.readFileSync(pagePath, "utf-8");

describe("Landing page metadata", () => {
  it("includes OG image", () => {
    expect(content).toMatch(/images:\s*\[/);
    expect(content).toMatch(/og-landing\.png/);
  });

  it("includes Twitter card", () => {
    expect(content).toMatch(/twitter:\s*\{/);
    expect(content).toMatch(/summary_large_image/);
  });
});
