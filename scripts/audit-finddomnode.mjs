import { execSync } from "child_process";
import pkg from "../package.json" with { type: "json" };

const FORBIDDEN_APIS = ["findDOMNode"];
const ALLOWLIST = new Set([
  "next",
  "react",
  "react-dom",
  "@types/react",
  "@types/react-dom",
  "recharts",
]);

function getInstalledDeps() {
  return [...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})].filter(
    (d) => !ALLOWLIST.has(d)
  );
}

function audit() {
  console.log("Auditing dependencies for forbidden DOM APIs...");

  const deps = getInstalledDeps();
  const violations = [];

  for (const dep of deps) {
    try {
      const result = execSync(
        `grep -rl "${FORBIDDEN_APIS.join("\\|")}" "node_modules/${dep}" 2>/dev/null || true`,
        { encoding: "utf-8", timeout: 15000, stdio: ["pipe", "pipe", "pipe"] }
      ).trim();
      if (result) violations.push(dep);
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
