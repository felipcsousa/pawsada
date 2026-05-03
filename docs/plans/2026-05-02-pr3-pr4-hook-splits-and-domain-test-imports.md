# PR3/PR4 Hook Splits and Domain Test Imports Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Split the reservations/today screen hook internals into smaller focused hooks and migrate test/mocking imports away from legacy `@/lib/*` reservation shims without changing behavior.

**Architecture:** Keep `src/views/app/reservations/hooks.ts` and `src/views/app/today/hooks.ts` as stable composition adapters so `ReservationsPage.tsx` and `TodayPage.tsx` can keep the same return shapes. Extract only responsibility boundaries that already exist implicitly inside `screenQueries.ts` and `screenMutations.ts`: queries, availability derivation, status/stay mutations, and edit-surface mutation helpers; keep toast copy, invalidation order, batch behavior, dialogs/drawers, and analytics exactly where they behave today.

**Tech Stack:** Next.js App Router, React, TypeScript, TanStack Query, Jest, Testing Library

---

## Baseline evidence

- `npm run test` currently passes in this worktree with **102 suites / 658 tests** (per workflow brief).

## Current architecture analysis

- `src/views/app/reservations/hooks.ts` and `src/views/app/today/hooks.ts` are already thin adapters, but the real complexity is concentrated in `src/views/app/reservations/screenMutations.ts`, `src/views/app/reservations/screenQueries.ts`, `src/views/app/today/screenMutations.ts`, and `src/views/app/today/screenQueries.ts`.
- Reservations currently mixes five mutation concerns in one file: status transition, stay transition, wing edit, date edit, pets edit, plus cache invalidation and surface resets. That is the highest-risk refactor point because one file owns toasts, invalidation targets, and selected-reservation synchronization.
- Today currently mixes hotel/wings/reservations/activity queries with availability derivation in one file, and keeps quick check-in mutation + analytics + invalidation in a second file. The split is smaller but still risky because quick check-in depends on exact invalidation order and failure analytics.
- PR4 scope is mechanical but broad: several tests still import types or helpers from `@/lib/reservations/*`, `@/lib/supabase/reservations`, or `@/lib/messages/*`. Those should move to `@/domains/reservations` or `@/domains/reservations/messaging/*` without changing assertions.

---

### Task 1: Split reservations hook internals into focused modules

**Files:**
- Modify: `src/views/app/reservations/hooks.ts`
- Modify: `src/views/app/reservations/screenQueries.ts`
- Modify: `src/views/app/reservations/screenMutations.ts`
- Add: `src/views/app/reservations/useReservationsDataQueries.ts`
- Add: `src/views/app/reservations/useReservationsStatusMutation.ts`
- Add: `src/views/app/reservations/useReservationsStayMutation.ts`
- Add: `src/views/app/reservations/useReservationsEditSurfaceMutations.ts`

**Steps:**
1. Move hotel/wings/reservations fetching and query keys from `screenQueries.ts` into `useReservationsDataQueries.ts`.
2. Keep availability-window and `wingsWithAvailability` derivation separate inside `screenQueries.ts` or extract them behind a tiny helper there; do not change query enablement behavior for the new-reservation surface.
3. Move only the status mutation into `useReservationsStatusMutation.ts`, preserving toast copy, invalidation targets/order, and selected-reservation sync.
4. Move only the stay mutation into `useReservationsStayMutation.ts`, preserving checkout validation, `batchUpdateStays`, error wording, invalidation targets/order, and `setPendingStayAction(null)` timing.
5. Move wing/dates/pets mutations plus `handleReservationCreated` into `useReservationsEditSurfaceMutations.ts`, preserving dialog-close/reset behavior and invalidation order.
6. Leave `useReservationsPageData()` returning the same object keys consumed by `ReservationsPage.tsx` unless a name change is forced by TypeScript.

**Acceptance criteria:**
- `ReservationsPage.tsx` does not need behavioral changes beyond import/typing alignment.
- Reservations status, stay, and edit-surface logic live in separate focused hooks.
- Toast copy, invalidation order, batch behavior, and dialog/reset semantics remain unchanged.

---

### Task 2: Split today hook internals into focused modules

**Files:**
- Modify: `src/views/app/today/hooks.ts`
- Modify: `src/views/app/today/screenQueries.ts`
- Modify: `src/views/app/today/screenMutations.ts`
- Add: `src/views/app/today/useTodayDataQueries.ts`
- Add: `src/views/app/today/useTodayQuickCheckinMutation.ts`
- Add: `src/views/app/today/useTodayAvailability.ts`

**Steps:**
1. Move hotel/wings/reservations/activity queries from `screenQueries.ts` into `useTodayDataQueries.ts`.
2. Move availability-window and `wingsWithAvailability` derivation into `useTodayAvailability.ts`, preserving the current `reservationRangeStartIso` logic and `createCapacityContext` inputs.
3. Move only the quick check-in mutation into `useTodayQuickCheckinMutation.ts`, preserving the exact success/error toast copy, analytics events, invalidation targets/order, and `setPendingStayAction(null)` timing.
4. Keep `useTodayPageData()` returning the same keys currently consumed by `TodayPage.tsx`.

**Acceptance criteria:**
- `TodayPage.tsx` keeps the same data contract whenever possible.
- Quick check-in behavior, analytics, and invalidation sequence remain unchanged.
- Availability derivation is isolated from raw query wiring.

---

### Task 3: Migrate mocks and tests from legacy reservation shims to domain exports

**Files:**
- Modify: `src/views/app/today/__tests__/QuickCheckinDialog.test.tsx`
- Modify: `src/views/app/today/__tests__/utils.test.ts`
- Modify: `src/views/app/today/__tests__/NewReservationDrawer.test.tsx`
- Modify: `src/views/app/today/__tests__/NewReservationDrawerSimplified.test.tsx`
- Modify: `src/views/app/today/__tests__/NewReservationDrawer.accessibility.test.tsx`
- Modify: `src/views/app/today/__tests__/NewReservationDrawer.tutorMode.test.tsx`
- Modify: `src/views/app/reservations/__tests__/ReservationDetailsDrawer.test.tsx`
- Modify: `src/views/public/__tests__/ReservationWidget.test.tsx`
- Modify: `src/hooks/__tests__/useReservationSelection.test.tsx`
- Modify: `src/lib/messages/__tests__/context.test.ts`
- Modify: `src/lib/messages/__tests__/renderer.test.ts`
- Modify: `src/lib/messages/__tests__/templates.test.ts`
- Modify: `src/lib/reservations/__tests__/pricingFingerprint.test.ts`
- Modify: `src/lib/reservations/__tests__/reservationValidation.test.ts`

**Steps:**
1. Replace `@/lib/supabase/reservations` type imports/mocks with `@/domains/reservations` exports.
2. Replace `@/lib/reservations/*` imports with `@/domains/reservations` or the exact public domain export already re-exported there.
3. Replace `@/lib/messages/*` imports with `@/domains/reservations/messaging/*` or `@/domains/reservations` public exports.
4. Keep all test data, mocks, and assertions behavior-identical; only change import targets and mock module boundaries.
5. If a test currently mocks `@/lib/supabase/reservations`, move that mock to `@/domains/reservations` or `@/domains/reservations/repositories/reservations` based on the symbol under test.

**Acceptance criteria:**
- No test assertion text or behavioral expectations change.
- Tests stop depending on legacy reservation/message shim paths within the scoped files above.
- Mock targets align with the real domain exports used by production code.

---

### Task 4: Regression verification and cleanup

**Files:**
- Modify only files touched in Tasks 1-3 if lint/types require import cleanup.

**Steps:**
1. Run targeted tests after each task before proceeding.
2. Run the reservations/today integration tests to verify page contracts still hold.
3. Run full `npm run test` last to confirm the baseline suite count still passes.

**Acceptance criteria:**
- Hook refactor remains internal; page behavior stays stable.
- No changes to toast copy, invalidation order, batch behavior, dialog/drawer flow, or analytics.
- Final test pass matches the baseline expectation from the brief.

---

## Main risks and mitigation

- **Risk: hidden invalidation drift during extraction.** Mitigation: extract one mutation at a time and preserve existing `invalidateReservationQueries(...)` call sites and argument builders verbatim before any cleanup.
- **Risk: local state resets move to the wrong layer.** Mitigation: keep `setPendingAction`, `setPendingStayAction`, `setPendingWingUpdate`, `setPendingDatesUpdate`, and `setPendingPetsUpdate` inside the same mutation lifecycle callbacks they use today.
- **Risk: quick check-in analytics or failure handling changes accidentally.** Mitigation: isolate `useTodayQuickCheckinMutation.ts` by copy-first extraction, then trim only imports/types.
- **Risk: tests become green for the wrong reason after mock-path migration.** Mitigation: change only import targets first, then rerun targeted suites before touching any assertion or fixture shape.

## Suggested sequencing

1. Reservations module split.
2. Reservations regression tests.
3. Today module split.
4. Today regression tests.
5. Legacy test/mock import migration.
6. Full suite, lint, build.
