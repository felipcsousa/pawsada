# Auth Boundary and Public Page View-Model Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Normalize auth behind an explicit domain boundary and separate cached public-page queries from `PublicHotelPageData` assembly without changing current behavior.

**Architecture:** Put the explicit auth boundary in `src/domains/platform/auth` because auth is a cross-cutting platform capability and the repo already centralizes app/runtime boundaries under `src/domains/platform`. Keep Supabase client access in infra, preserve `src/lib/supabase/auth.ts` as a compatibility shim for old consumers/tests, and migrate only the scoped auth UI/hook consumers first. For the public page, keep cached fetchers and RPC loading in `publicPage.ts`, extract a pure assembler for `PublicHotelPageData`, and keep `getPublicHotelPageData` as the stable public facade.

**Tech Stack:** Next.js App Router, React, TypeScript, Supabase, Jest, Testing Library

---

## Boundary decision

- **Chosen boundary:** `src/domains/platform/auth`
- **Rationale:** This repo reserves `src/domains/*` for business/platform boundaries and explicitly discourages feature logic in `src/lib`. Auth here is not a standalone product domain; it is shared platform behavior used by multiple app entry flows. Putting it under `platform` avoids a new top-level domain for a thin slice, keeps imports aligned with existing `@/domains/platform` usage, and still leaves Supabase implementation details in infra.

## Constraints that must not change

- Do not change redirects.
- Do not change auth error messages.
- Do not change forgot/reset password flow.
- Do not change storage cleanup in logout.
- Do not change session handling or session fallback behavior.
- Do not break `src/lib/supabase/auth.ts` while old consumers/tests still exist.
- Do not change `unstable_cache`, `revalidate`, slug publishing, availability logic, or public reservation status behavior.
- Keep `getPublicHotelPageData` as the public facade.
- Preserve `src/domains/public-page/publicPage.test.ts` expectations.

---

### Task 1: Add the explicit auth boundary

**Files:**
- Create: `src/domains/platform/auth.ts`
- Modify: `src/domains/platform/index.ts`
- Modify: `src/lib/supabase/auth.ts`
- Test: `src/views/auth/__tests__/Login.test.tsx`
- Test: `src/views/auth/__tests__/Signup.test.tsx`
- Test: `src/views/auth/__tests__/Signup.Security.test.tsx`
- Test: `src/hooks/__tests__/useLogout.clearStorage.test.ts`

**Step 1: Write the failing boundary-export test updates**

- Update the scoped tests to mock `@/domains/platform/auth` in the files that will migrate away from `@/lib/supabase/auth`.
- Keep the assertions identical; only change the mock target.

**Step 2: Run targeted tests to verify they fail for the missing module/export**

Run:

```bash
npm run test -- src/views/auth/__tests__/Login.test.tsx
```

Expected: FAIL with module not found or missing export for `@/domains/platform/auth`.

**Step 3: Write minimal implementation**

- Create `src/domains/platform/auth.ts` by moving these exact functions from `src/lib/supabase/auth.ts` with logic unchanged:
  - `signUpWithEmail`
  - `signInWithEmail`
  - `resetPasswordForEmail`
  - `signOut`
- Keep the same local types and the same `authErrorMessages` mapping.
- Re-export from `src/domains/platform/index.ts`.
- Replace `src/lib/supabase/auth.ts` with a compatibility shim:

```ts
export {
  signInWithEmail,
  signOut,
  signUpWithEmail,
  resetPasswordForEmail,
} from "@/domains/platform/auth";
```

**Step 4: Run targeted tests to verify the new boundary resolves**

Run:

```bash
npm run test -- src/views/auth/__tests__/Login.test.tsx
```

Expected: test file runs; any remaining failures are now from production imports not yet migrated.

**Step 5: Commit**

```bash
git add src/domains/platform/auth.ts src/domains/platform/index.ts src/lib/supabase/auth.ts src/views/auth/__tests__/Login.test.tsx src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx src/hooks/__tests__/useLogout.clearStorage.test.ts
git commit -m "refactor: add explicit platform auth boundary"
```

**Acceptance criteria:**
- The new auth boundary exists at `src/domains/platform/auth.ts`.
- `src/lib/supabase/auth.ts` remains usable as a shim.
- No auth logic changes beyond file movement/re-exporting.

---

### Task 2: Migrate `Login.tsx` to the new auth boundary

**Files:**
- Modify: `src/views/auth/Login.tsx`
- Test: `src/views/auth/__tests__/Login.test.tsx`

**Step 1: Write the failing test**

- Update `src/views/auth/__tests__/Login.test.tsx` so it mocks `@/domains/platform/auth` and still asserts the same login call and redirect behavior.

**Step 2: Run test to verify it fails before implementation**

Run:

```bash
npm run test -- src/views/auth/__tests__/Login.test.tsx
```

Expected: FAIL because `Login.tsx` still imports `@/lib/supabase/auth`.

**Step 3: Write minimal implementation**

- Change only this import in `src/views/auth/Login.tsx`:

```ts
import { signInWithEmail } from "@/domains/platform/auth";
```

- Do not alter:
  - `getSafeRedirectPath` usage
  - success/error toast copy
  - redirect target
  - session-required branch
  - existing `console.error`

**Step 4: Run test to verify it passes**

Run:

```bash
npm run test -- src/views/auth/__tests__/Login.test.tsx
```

Expected: PASS.

**Step 5: Commit**

```bash
git add src/views/auth/Login.tsx src/views/auth/__tests__/Login.test.tsx
git commit -m "refactor: move login to platform auth boundary"
```

**Acceptance criteria:**
- `Login.tsx` no longer imports `@/lib/supabase/auth`.
- Login behavior, redirect, and error handling stay unchanged.

---

### Task 3: Migrate `Signup.tsx` to the new auth boundary

**Files:**
- Modify: `src/views/auth/Signup.tsx`
- Test: `src/views/auth/__tests__/Signup.test.tsx`
- Test: `src/views/auth/__tests__/Signup.Security.test.tsx`

**Step 1: Write the failing tests**

- Update both signup tests to mock `@/domains/platform/auth` and preserve the exact assertions.

**Step 2: Run tests to verify they fail before implementation**

Run:

```bash
npm run test -- src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx
```

Expected: FAIL because `Signup.tsx` still imports `@/lib/supabase/auth`.

**Step 3: Write minimal implementation**

- Change only this import in `src/views/auth/Signup.tsx`:

```ts
import { signUpWithEmail } from "@/domains/platform/auth";
```

- Preserve:
  - validation schema
  - email-confirmation branch
  - onboarding redirect
  - toast copy
  - security constraints on password length/content

**Step 4: Run tests to verify they pass**

Run:

```bash
npm run test -- src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx
```

Expected: PASS.

**Step 5: Commit**

```bash
git add src/views/auth/Signup.tsx src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx
git commit -m "refactor: move signup to platform auth boundary"
```

**Acceptance criteria:**
- `Signup.tsx` no longer imports `@/lib/supabase/auth`.
- Signup success, confirmation, validation, and redirect behavior remain unchanged.

---

### Task 4: Migrate `ForgotPassword.tsx` and `useLogout.ts`

**Files:**
- Modify: `src/views/auth/ForgotPassword.tsx`
- Modify: `src/hooks/useLogout.ts`
- Test: `src/hooks/__tests__/useLogout.clearStorage.test.ts`

**Step 1: Write the failing logout test update**

- Update `src/hooks/__tests__/useLogout.clearStorage.test.ts` to mock `@/domains/platform/auth` instead of `@/lib/supabase/auth`.

**Step 2: Run test to verify it fails before implementation**

Run:

```bash
npm run test -- src/hooks/__tests__/useLogout.clearStorage.test.ts
```

Expected: FAIL because `useLogout.ts` still imports `@/lib/supabase/auth`.

**Step 3: Write minimal implementation**

- Change imports only:

```ts
// src/views/auth/ForgotPassword.tsx
import { resetPasswordForEmail } from "@/domains/platform/auth";

// src/hooks/useLogout.ts
import { signOut } from "@/domains/platform/auth";
```

- Do not change:
  - `/auth/reset-password` recovery flow
  - resend flow
  - logout storage cleanup function
  - logout success/error copy
  - `/auth/login` navigation target

**Step 4: Run tests to verify they pass**

Run:

```bash
npm run test -- src/hooks/__tests__/useLogout.clearStorage.test.ts
```

Expected: PASS.

**Step 5: Commit**

```bash
git add src/views/auth/ForgotPassword.tsx src/hooks/useLogout.ts src/hooks/__tests__/useLogout.clearStorage.test.ts
git commit -m "refactor: move forgot password and logout to auth boundary"
```

**Acceptance criteria:**
- `ForgotPassword.tsx` and `useLogout.ts` no longer import `@/lib/supabase/auth`.
- Reset-password initiation and logout storage cleanup remain unchanged.

---

### Task 5: Separate public-page query loading from view-model assembly

**Files:**
- Modify: `src/domains/public-page/publicPage.ts`
- Test: `src/domains/public-page/publicPage.test.ts`
- Optional Create: `src/domains/public-page/publicPageViewModel.ts`

**Step 1: Write the failing test**

- Extend `src/domains/public-page/publicPage.test.ts` only if needed to lock the facade behavior while allowing internal extraction.
- Keep all existing expectations intact.

**Step 2: Run test to verify the current baseline**

Run:

```bash
npm run test -- src/domains/public-page/publicPage.test.ts
```

Expected: PASS before refactor; this is the safety baseline.

**Step 3: Write minimal implementation**

- Keep these query/data-source functions in place with unchanged semantics:
  - `fetchPublishedHotelBySlug`
  - `fetchPublicHotelWings`
  - `fetchPublicAvailabilityReservations`
- Extract only the assembly block into a pure helper, for example:

```ts
export function buildPublicHotelPageData(args: {
  hotel: PublicHotelRecord;
  wings: WingWithRelations[];
  reservations: PublicAvailabilityRow[];
  availabilityStartIso: string;
  availabilityEndIso: string;
}): PublicHotelPageData {
  const wingsWithAvailability = buildAvailabilityPayloads({
    wings: args.wings,
    reservations: args.reservations as AvailabilityReservation[],
    startDate: args.availabilityStartIso,
    endDate: args.availabilityEndIso,
    alertThreshold: args.hotel.capacity_alert_threshold ?? 80,
  });

  return {
    hotel: args.hotel,
    wings: args.wings,
    reservations: args.reservations,
    wingsWithAvailability,
  };
}
```

- Refactor `getPublicHotelPageData` to orchestrate fetching and call the pure helper.
- Do not alter cache keys, `revalidate`, RPC name, RPC payload, publishing filter, or null-return behavior.

**Step 4: Run test to verify it passes**

Run:

```bash
npm run test -- src/domains/public-page/publicPage.test.ts
```

Expected: PASS with unchanged assertions.

**Step 5: Commit**

```bash
git add src/domains/public-page/publicPage.ts src/domains/public-page/publicPage.test.ts src/domains/public-page/publicPageViewModel.ts
git commit -m "refactor: isolate public page view model assembly"
```

**Acceptance criteria:**
- Cached query functions and pure page-data assembly are structurally separated.
- `getPublicHotelPageData` stays public and returns the same shape.
- Existing public-page tests still pass.

---

### Task 6: Final verification and review

**Files:**
- Modify only previously touched files if lint/type cleanup is required.

**Step 1: Run targeted regression tests**

Run:

```bash
npm run test -- src/views/auth/__tests__/Login.test.tsx src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx src/hooks/__tests__/useLogout.clearStorage.test.ts src/domains/public-page/publicPage.test.ts
```

Expected: PASS.

**Step 2: Run repository verification**

Run:

```bash
npm run lint && npm run test && npm run build
```

Expected: all commands exit successfully.

**Step 3: Review the explicit no-change constraints**

- Confirm no diffs in:
  - redirects
  - auth error copy
  - reset password flow
  - storage cleanup behavior
  - session handling
  - `unstable_cache`/`revalidate`
  - slug publishing filter
  - availability assembly inputs
  - public reservation status behavior

**Step 4: Commit final cleanup if needed**

```bash
git add src/domains/platform/auth.ts src/domains/platform/index.ts src/lib/supabase/auth.ts src/views/auth/Login.tsx src/views/auth/Signup.tsx src/views/auth/ForgotPassword.tsx src/hooks/useLogout.ts src/views/auth/__tests__/Login.test.tsx src/views/auth/__tests__/Signup.test.tsx src/views/auth/__tests__/Signup.Security.test.tsx src/hooks/__tests__/useLogout.clearStorage.test.ts src/domains/public-page/publicPage.ts src/domains/public-page/publicPage.test.ts src/domains/public-page/publicPageViewModel.ts
git commit -m "refactor: normalize auth boundary and public page assembly"
```

**Acceptance criteria:**
- All scoped regressions are covered by targeted tests.
- Full lint/test/build passes.
- All listed no-change constraints remain true.

---

## Key risks and mitigation

- **Risk: auth flow regression during move.** Mitigation: copy-first extraction, import-only migration, no logic rewrites in the same step.
- **Risk: legacy consumers break too early.** Mitigation: keep `src/lib/supabase/auth.ts` as a re-export shim until later cleanup work.
- **Risk: reset password flow changes indirectly.** Mitigation: do not modify `src/views/auth/ResetPassword.tsx`; only preserve the existing `resetPasswordForEmail` redirect behavior.
- **Risk: public-page cache semantics drift.** Mitigation: leave cached fetchers where they are and extract only the pure assembly code.
- **Risk: logout cleanup changes silently.** Mitigation: preserve `clearOnboardingStorage()` byte-for-byte and keep the existing hook test green.

## Suggested sequencing

1. Add the new auth boundary and compatibility shim.
2. Migrate login and its test.
3. Migrate signup and its tests.
4. Migrate forgot-password and logout plus logout test.
5. Extract public-page assembly helper while keeping facade/query behavior.
6. Run targeted tests, then `lint`, full `test`, and `build`.

## Assumptions / blockers

- Assumption: no hidden consumer depends on extra non-exported internals from `src/lib/supabase/auth.ts`; if found, extend the shim exports.
- Assumption: maintainers accept `@/domains/platform/auth` as the explicit app-wide auth boundary.
- No blocker found during plan authoring.
