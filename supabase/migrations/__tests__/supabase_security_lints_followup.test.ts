import * as fs from "fs";
import * as path from "path";

/**
 * Regression tests for the follow-up Supabase security lint fixes.
 *
 * These tests verify the migration at
 * `20260423223000_fix_supabase_security_lints.sql` contains all
 * required SQL statements to clear remaining lint findings.
 *
 * Lint findings addressed:
 * 1. View `hotel_wing_availability` missing `security_invoker = true`
 * 2. Function `handle_updated_at()` missing `search_path` on SECURITY DEFINER
 *    (live-DB only; not in repo migrations)
 * 3. Broad SELECT policy on `hotel-covers` bucket replaced with owner-scoped
 *    policy required by upload({ upsert: true }) in hotels.ts
 *
 * Not addressed via migration (requires dashboard/manual action):
 * - Extension `pg_net` in public schema: pg_net is non-relocatable
 *   (relocatable = false), so ALTER EXTENSION SET SCHEMA is not safe.
 *   Suppress or accept the extension_in_public warning in the dashboard.
 */

const MIGRATION_FILENAME =
  "20260423223000_fix_supabase_security_lints.sql";
const MIGRATION_PATH = path.resolve(__dirname, "..", MIGRATION_FILENAME);

function readMigration(): string {
  return fs.readFileSync(MIGRATION_PATH, "utf-8");
}

describe("Supabase security lints follow-up migration", () => {
  it("should exist at the expected path", () => {
    expect(fs.existsSync(MIGRATION_PATH)).toBe(true);
  });

  describe("Fix 1: hotel_wing_availability view security_invoker", () => {
    let sql: string;
    beforeAll(() => {
      sql = readMigration();
    });

    it("should set security_invoker = true on the view", () => {
      expect(sql).toContain(
        "ALTER VIEW public.hotel_wing_availability SET (security_invoker = true)",
      );
    });
  });

  describe("Fix 2: handle_updated_at search_path hardening", () => {
    let sql: string;
    beforeAll(() => {
      sql = readMigration();
    });

    it("should query pg_proc for functions named handle_updated_at returning trigger", () => {
      expect(sql).toContain("handle_updated_at");
      expect(sql).toContain("pg_proc");
    });

    it("should use prorettype = 'trigger'::regtype to match only trigger-returning variants", () => {
      expect(sql).toContain("'trigger'::regtype");
    });

    it("should use ALTER FUNCTION dynamically via regprocedure to preserve body/signature", () => {
      // Must NOT contain CREATE OR REPLACE for handle_updated_at
      expect(sql).not.toMatch(
        /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+.*handle_updated_at/i,
      );
      // Must contain the safe ALTER FUNCTION pattern
      expect(sql).toMatch(/ALTER\s+FUNCTION/i);
      expect(sql).toContain("SET search_path = pg_catalog, public");
    });

    it("should be guarded so it is a no-op when no matching function exists", () => {
      // The loop should use FOR ... IN SELECT so it simply iterates zero rows
      // when the function is absent — no IF … to_regprocedure guard needed
      expect(sql).toMatch(/FOR\s+\w+\s+IN\s+SELECT/i);
    });
  });

  describe("pg_net: must NOT attempt schema relocation", () => {
    let sql: string;
    beforeAll(() => {
      sql = readMigration();
    });

    it("should not contain ALTER EXTENSION pg_net SET SCHEMA", () => {
      expect(sql).not.toContain("ALTER EXTENSION pg_net SET SCHEMA");
    });

    it("should not reference extensions.http_post", () => {
      expect(sql).not.toContain("extensions.http_post");
    });
  });

  describe("Fix 3: hotel-covers broad SELECT policy removal", () => {
    let sql: string;
    beforeAll(() => {
      sql = readMigration();
    });

    it("should drop the repo-managed broad listing policy", () => {
      expect(sql).toContain(
        'DROP POLICY IF EXISTS "Public read hotel covers" ON storage.objects',
      );
    });

    it("should drop the live-only broad listing policy", () => {
      expect(sql).toContain(
        'DROP POLICY IF EXISTS "Allow public read for hotel covers" ON storage.objects',
      );
    });

    it("should create an owner-scoped SELECT policy for upsert support", () => {
      expect(sql).toContain("Authenticated read own hotel covers");
      expect(sql).toContain(
        "(storage.foldername(name))[1] = auth.uid()::text",
      );
    });

    it("should scope the SELECT policy to authenticated users only", () => {
      const createIndex = sql.indexOf("Authenticated read own hotel covers");
      const policyBlock = sql.substring(createIndex);

      expect(policyBlock).toContain("TO authenticated");
      expect(policyBlock).toContain("bucket_id = 'hotel-covers'");
    });

    it("should not re-introduce a bucket-wide public SELECT policy", () => {
      expect(sql).not.toMatch(
        /CREATE\s+POLICY[^;]*hotel-covers[^;]*TO\s+(anon|public)[^;]*SELECT/i,
      );
    });
  });
});
