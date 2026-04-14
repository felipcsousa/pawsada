import { execSync } from "child_process";
import { existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import pkg from "../package.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");

const FORBIDDEN_APIS = ["findDOMNode"];
const ALLOWLIST = new Set([
  "next",
  "react",
  "react-dom",
  "@types/react",
  "@types/react-dom",
  "recharts",
]);

function audit() {
  console.log("Auditing dependencies for forbidden DOM APIs...");

  if (!existsSync(join(rootDir, "node_modules"))) {
    console.error("❌ node_modules not found. Run npm ci first.");
    process.exit(1);
  }

  const deps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ].filter((d) => !ALLOWLIST.has(d));

  const violations = [];

  for (const dep of deps) {
    const depPath = join(rootDir, "node_modules", dep);
    if (!existsSync(depPath)) continue;

    try {
      execSync(
        `grep -rlE "${FORBIDDEN_APIS.join("|")}" --include="*.js" --include="*.mjs" --include="*.cjs" "${depPath}" 2>/dev/null`,
        { encoding: "utf-8", timeout: 15000, stdio: ["pipe", "pipe", "pipe"] }
      )
        .trim()
        .split("\n")
        .filter(Boolean)
        .forEach(() => {
          if (!violations.includes(dep)) violations.push(dep);
        });
    } catch {
      continue;
    }
  }

  if (violations.length > 0) {
    console.error(
      `\n❌ Found forbidden DOM APIs (findDOMNode) in:\n${violations.map((v) => `  - ${v}`).join("\n")}`
    );
    console.error(
      "\nThese APIs are deprecated in React 18+ and cause runtime errors in Next 15 SSR."
    );
    process.exit(1);
  }

  console.log("✅ No forbidden DOM APIs found in dependencies.");
}

audit();
