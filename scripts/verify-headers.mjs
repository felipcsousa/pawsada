import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const REQUIRED_HEADERS = [
  "Strict-Transport-Security",
  "X-Frame-Options",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
];

function verify() {
  console.log("Verifying security headers configuration...");

  const middlewareSrc = readFileSync(join(__dirname, "../middleware.ts"), "utf-8");

  const missing = REQUIRED_HEADERS.filter((h) => {
    const re = new RegExp(`\\.set\\s*\\(\\s*["']${h}["']`, "i");
    return !re.test(middlewareSrc);
  });

  if (missing.length > 0) {
    console.error(
      "❌ Missing required security headers in middleware.ts:",
      missing.join(", ")
    );
    process.exit(1);
  }

  console.log("✅ Security headers verification passed.");
}

verify();
