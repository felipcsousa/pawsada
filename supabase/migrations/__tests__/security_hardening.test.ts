import { jest } from "@jest/globals";
import * as fs from "fs";
import * as path from "path";

/**
 * Regression tests for security hardening changes.
 *
 * These tests verify:
 * a. serviceRoleClient.ts cannot be imported in a non-server context
 * b. The support tickets route does NOT include Authorization header
 * c. The migration SQL contains expected security hardening statements
 * d. RLS is enabled for all 4 tutor/pet tables
 * e. Functions are recreated with search_path = public
 */

describe("Security Regression Tests", () => {
  const worktreeRoot = path.resolve(__dirname, "../../../");
  const supportRoutePath = path.join(worktreeRoot, "app/api/support/tickets/route.ts");

  function readSupportRouteContent(): string | null {
    if (!fs.existsSync(supportRoutePath)) return null;
    return fs.readFileSync(supportRoutePath, "utf-8");
  }

  describe("serviceRoleClient.ts - server-only import", () => {
    it("should have 'server-only' import as first line to prevent client bundling", () => {
      const filePath = path.join(
        worktreeRoot,
        "src/integrations/supabase/serviceRoleClient.ts",
      );
      const content = fs.readFileSync(filePath, "utf-8");
      const firstLine = content.split("\n")[0].trim();

      expect(firstLine).toBe('import "server-only";');
    });

    it("should export getSupabaseServiceRole function", () => {
      const filePath = path.join(
        worktreeRoot,
        "src/integrations/supabase/serviceRoleClient.ts",
      );
      const content = fs.readFileSync(filePath, "utf-8");

      expect(content).toContain("export function getSupabaseServiceRole()");
    });

    it("should have JSDoc warning against client-side usage", () => {
      const filePath = path.join(
        worktreeRoot,
        "src/integrations/supabase/serviceRoleClient.ts",
      );
      const content = fs.readFileSync(filePath, "utf-8");

      expect(content).toContain("Nunca importe este cliente em componentes/client-side");
    });
  });

  describe("support tickets route - Authorization header NOT sent", () => {
    it("should NOT include SUPABASE_SERVICE_ROLE_KEY in edge function call", () => {
      const content = readSupportRouteContent();
      if (!content) {
        expect(fs.existsSync(supportRoutePath)).toBe(false);
        return;
      }

      // Verify the route does NOT include Authorization header
      expect(content).not.toContain("Authorization");
      expect(content).not.toContain("Bearer");
      expect(content).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    });

    it("should only send x-edge-internal-secret header to edge function", () => {
      const content = readSupportRouteContent();
      if (!content) {
        expect(fs.existsSync(supportRoutePath)).toBe(false);
        return;
      }

      // The headers block should only have Content-Type and x-edge-internal-secret
      const headersMatch = content.match(/headers:\s*\{([^}]+)\}/);
      expect(headersMatch).toBeTruthy();

      const headersBlock = headersMatch![1];
      expect(headersBlock).toContain("x-edge-internal-secret");
      expect(headersBlock).not.toContain("Authorization");
    });
  });

  describe("migration SQL - security hardening statements", () => {
    let migrationContent: string;

    beforeAll(() => {
      const migrationPath = path.join(
        worktreeRoot,
        "supabase/migrations/20251215233000_fix_security_warnings.sql",
      );
      migrationContent = fs.readFileSync(migrationPath, "utf-8");
    });

    it("should exist at expected path", () => {
      const migrationPath = path.join(
        worktreeRoot,
        "supabase/migrations/20251215233000_fix_security_warnings.sql",
      );
      expect(fs.existsSync(migrationPath)).toBe(true);
    });

    describe("RLS enablement for 4 tutor/pet tables", () => {
      const rlsEnabledTables = [
        "hotel_tutors",
        "hotel_pets",
        "hotel_pet_tutors",
        "hotel_reservation_pets",
      ];

      it.each(rlsEnabledTables)(
        "should enable RLS on public.%s",
        (tableName) => {
          expect(migrationContent).toContain(
            `ALTER TABLE public.${tableName} ENABLE ROW LEVEL SECURITY`,
          );
        },
      );

      it("should create owner-scoped policies for all 4 tables", () => {
        expect(migrationContent).toContain("Hotel owners manage tutors");
        expect(migrationContent).toContain("Hotel owners manage pets");
        expect(migrationContent).toContain("Hotel owners manage pet tutors");
        expect(migrationContent).toContain("Hotel owners manage reservation pets");
      });
    });

    describe("function recreation with search_path = public", () => {
      it("should recreate cancel_expired_holds() with SET search_path = public", () => {
        expect(migrationContent).toContain(
          "CREATE OR REPLACE FUNCTION cancel_expired_holds()",
        );
        expect(migrationContent).toContain("SET search_path = public");
      });

      it("should recreate is_hotel_owner() with SET search_path = public", () => {
        expect(migrationContent).toContain(
          "CREATE OR REPLACE FUNCTION public.is_hotel_owner",
        );
        expect(migrationContent).toMatch(/SET search_path\s*=\s*public/);
      });

      it("should use SECURITY DEFINER on both functions", () => {
        expect(migrationContent).toContain("SECURITY DEFINER");
      });
    });

    describe("least-privilege execute permissions", () => {
      it("should revoke EXECUTE from PUBLIC for is_hotel_owner", () => {
        expect(migrationContent).toContain(
          'REVOKE EXECUTE ON FUNCTION public.is_hotel_owner(uuid) FROM PUBLIC',
        );
      });

      it("should grant EXECUTE to anon, authenticated and service_role for is_hotel_owner", () => {
        expect(migrationContent).toContain(
          "GRANT EXECUTE ON FUNCTION public.is_hotel_owner(uuid) TO anon, authenticated, service_role",
        );
      });

      it("should revoke EXECUTE from PUBLIC for cancel_expired_holds", () => {
        expect(migrationContent).toContain(
          "REVOKE EXECUTE ON FUNCTION public.cancel_expired_holds() FROM PUBLIC",
        );
      });

      it("should grant EXECUTE to service_role only for cancel_expired_holds", () => {
        expect(migrationContent).toContain(
          "GRANT EXECUTE ON FUNCTION public.cancel_expired_holds() TO service_role",
        );
      });
    });

    describe("beta_interests policy hardening", () => {
      it("should drop overly broad read policy", () => {
        expect(migrationContent).toContain(
          'DROP POLICY IF EXISTS "Allow authenticated read" ON public.beta_interests',
        );
      });

      it("should create service_role-only read policy", () => {
        expect(migrationContent).toContain(
          'CREATE POLICY "Service role can read beta interests"',
        );
        expect(migrationContent).toContain("TO service_role");
      });

      it("should restrict insert to pending status", () => {
        expect(migrationContent).toContain(
          'CREATE POLICY "Allow public beta interest insert"',
        );
        expect(migrationContent).toContain("WITH CHECK (status = 'pending')");
      });
    });

    describe("storage policy hardening", () => {
      it("should drop overly permissive upload policy", () => {
        expect(migrationContent).toContain(
          'DROP POLICY IF EXISTS "Authenticated upload hotel covers" ON storage.objects',
        );
      });

      it("should drop overly permissive update policy", () => {
        expect(migrationContent).toContain(
          'DROP POLICY IF EXISTS "Authenticated update hotel covers" ON storage.objects',
        );
      });

      it("should create ownership-check policies for hotel-covers", () => {
        expect(migrationContent).toContain("bucket_id = 'hotel-covers'");
        expect(migrationContent).toContain("auth.uid() IS NOT NULL");
        expect(migrationContent).toContain(
          "(storage.foldername(name))[1] = auth.uid()::text",
        );
      });
    });

    describe("legacy config cleanup", () => {
      it("should reset supabase.service_role_key", () => {
        expect(migrationContent).toContain(
          'ALTER DATABASE postgres RESET "supabase.service_role_key"',
        );
      });

      it("should reset supabase.functions_url", () => {
        expect(migrationContent).toContain(
          'ALTER DATABASE postgres RESET "supabase.functions_url"',
        );
      });
    });

    describe("transaction structure", () => {
      it("should be wrapped in BEGIN/COMMIT transaction", () => {
        expect(migrationContent).toContain("BEGIN");
        expect(migrationContent).toContain("COMMIT");
      });
    });
  });
});
