# Reservations and Today Screen Hooks Refactor Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Split the current reservations and today screen hooks into smaller units with single responsibilities, without changing screen behavior.

**Architecture:** Keep screen-specific orchestration in `src/views/app/**`, move only cross-screen stay-update batching into `src/domains/reservations`, and turn the current `hooks.ts` files into thin composition layers. Extract surface state, queries, mutations, and derived view-model logic into separate modules so pages stay render-focused and hook tests can target each seam directly.

**Tech Stack:** Next.js App Router, React, TypeScript, TanStack Query, Jest, Testing Library

---

## Current state summary

- `src/views/app/reservations/hooks.ts` owns five concerns at once: queries, availability shaping, mutation workflows, toast copy, and screen close/reset side effects.
- `src/views/app/today/hooks.ts` is smaller but repeats the same mixed pattern, especially for quick check-in mutation flow.
- `ReservationsPage.tsx` and `TodayPage.tsx` are slimmer than before, but still carry surface-state orchestration and derived view-model work that obscures the real page contract.
- The clearest next seams are: **screen queries**, **screen mutations**, **surface state**, and **pure selectors/view models**.

## Recommended extraction order

1. Shared stay-update batch helper
2. Reservations query/mutation split
3. Reservations surface-state + view-model split
4. Today query/mutation split on top of shared helper
5. Today surface-state + view-model split
6. Thin `hooks.ts` adapters + test cleanup

---

### Task 1: Extract shared stay-update batching

**Files:**
- Create: `src/domains/reservations/stayBatch.ts`
- Create: `src/domains/reservations/stayBatch.test.ts`
- Modify: `src/domains/reservations/index.ts`
- Modify: `src/views/app/reservations/hooks.ts`
- Modify: `src/views/app/today/hooks.ts`

**Implementation:**
1. Add a pure helper that receives the target reservations and a callback that performs one reservation update.
2. Preserve current behavior exactly: execute sequentially, accumulate successful updates, stop on first failure, and throw the same aggregated error shape.
3. Export it from `@/domains/reservations` and replace the duplicated loops in both screen hooks.

**Acceptance criteria:**
- Both pages stop duplicating the batch loop/error aggregation logic.
- Existing partial-success error wording remains unchanged.
- New unit test covers all-success and first-failure cases.

**Verification:**
- `npm run test -- --runInBand src/domains/reservations/stayBatch.test.ts`

---

### Task 2: Split reservations screen queries from mutations

**Files:**
- Create: `src/views/app/reservations/screenQueries.ts`
- Create: `src/views/app/reservations/screenMutations.ts`
- Modify: `src/views/app/reservations/hooks.ts`

**Implementation:**
1. Move hotel, wings, reservations, availability-window, `wingMap`, and `wingsWithAvailability` logic into `useReservationsScreenQueries`.
2. Move status, stay, wing, dates, and pets mutation setup into `useReservationsScreenMutations`.
3. Keep `hooks.ts` as a thin composer that wires query outputs into mutation dependencies and preserves the current external API used by `ReservationsPage.tsx`.

**Acceptance criteria:**
- `hooks.ts` becomes composition-only and no longer contains inline query or mutation definitions.
- Query-only changes do not require touching mutation code, and vice versa.
- Public contract consumed by `ReservationsPage.tsx` stays stable during this step.

**Verification:**
- `npm run test -- --runInBand src/views/app/__tests__/Reservations.test.tsx`

---

### Task 3: Extract reservations surface state and derived view model

**Files:**
- Create: `src/views/app/reservations/screenState.ts`
- Create: `src/views/app/reservations/viewModel.ts`
- Create: `src/views/app/reservations/viewModel.test.ts`
- Modify: `src/views/app/reservations/ReservationsPage.tsx`
- Modify: `src/views/app/reservations/types.ts`

**Implementation:**
1. Move `selectedReservation`, `pending*`, `isNewReservationOpen`, and all `has*Opened` sticky-mount logic into `useReservationsScreenState`.
2. Move filtering, search indexing, grouped reservation items, KPI counts, upcoming check-ins, and stay-action target resolution into pure selectors or a `useReservationsViewModel` hook backed by pure helpers.
3. Keep `ReservationsPage.tsx` focused on rendering and passing handlers into sections/dialogs.

**Acceptance criteria:**
- `ReservationsPage.tsx` no longer owns sticky surface-state bookkeeping.
- Reservation filtering/grouping/KPI computations are testable outside the page component.
- Group check-in target behavior remains unchanged.

**Verification:**
- `npm run test -- --runInBand src/views/app/reservations/viewModel.test.ts src/views/app/__tests__/Reservations.test.tsx`

---

### Task 4: Split today screen queries and mutations

**Files:**
- Create: `src/views/app/today/screenQueries.ts`
- Create: `src/views/app/today/screenMutations.ts`
- Modify: `src/views/app/today/hooks.ts`

**Implementation:**
1. Move hotel, active wings, reservations, activity feed query, availability window, and `wingsWithAvailability` logic into `useTodayScreenQueries`.
2. Move quick check-in mutation, toast copy, analytics calls, invalidation targets, and pending-action reset into `useTodayScreenMutations`.
3. Reuse `stayBatch.ts` so today and reservations follow one batch-update path.

**Acceptance criteria:**
- `src/views/app/today/hooks.ts` becomes a small composition wrapper.
- Quick check-in keeps its current analytics and invalidation behavior.
- Today-specific mutation copy remains in the today layer, not in the shared batch helper.

**Verification:**
- `npm run test -- --runInBand src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx`

---

### Task 5: Extract today surface state and page-level view model

**Files:**
- Create: `src/views/app/today/screenState.ts`
- Create: `src/views/app/today/viewModel.ts`
- Create: `src/views/app/today/viewModel.test.ts`
- Modify: `src/views/app/today/TodayPage.tsx`
- Modify: `src/views/app/today/utils.ts`

**Implementation:**
1. Move new-booking, quick-check-in, pending stay action, and sticky mount flags into `useTodayScreenState`.
2. Move overview metric aggregation and `isAllSimplifiedMode` derivation into pure helpers/hook in `viewModel.ts`.
3. Keep existing pure helpers in `utils.ts` for activity feed and occupancy chart data, but call them from the new view-model layer so `TodayPage.tsx` becomes mostly declarative.

**Acceptance criteria:**
- `TodayPage.tsx` stops owning effect-driven mount preservation logic.
- Revenue/check-in/check-out/pending/in-house/occupancy calculations are directly unit-tested.
- Existing onboarding banner behavior is untouched.

**Verification:**
- `npm run test -- --runInBand src/views/app/today/viewModel.test.ts src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx src/views/app/today/__tests__/utils.test.ts`

---

### Task 6: Stabilize imports, contracts, and regression coverage

**Files:**
- Modify: `src/views/app/reservations/ReservationsPage.tsx`
- Modify: `src/views/app/today/TodayPage.tsx`
- Modify: `src/views/app/__tests__/Reservations.test.tsx`
- Modify: `src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx`

**Implementation:**
1. Update tests to mock the new module boundaries instead of relying on the old monolithic `hooks.ts` internals.
2. Remove dead imports and ensure only thin composition hooks are imported by the pages.
3. Run full targeted regression plus repository-wide static verification.

**Acceptance criteria:**
- Tests describe module responsibilities more clearly after the split.
- No behavioral regressions in reservation dialogs, quick check-in, or cache invalidation.
- Final pages and hooks have visibly smaller, single-purpose modules.

**Verification:**
- `npm run test -- --runInBand src/views/app/__tests__/Reservations.test.tsx src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx src/domains/reservations/queryInvalidation.test.ts src/domains/reservations/stayBatch.test.ts src/views/app/reservations/viewModel.test.ts src/views/app/today/viewModel.test.ts src/views/app/today/__tests__/utils.test.ts`
- `npm run lint`
- `npm run build`

---

## Risks and mitigation

- **Risk: wrong ownership boundary for shared logic.** Mitigation: only move batch execution into `src/domains/reservations`; keep toast copy, analytics, and modal reset logic screen-specific.
- **Risk: Jest mocks become brittle after file splits.** Mitigation: add focused unit tests for new helpers and keep one integration test per page for end-to-end orchestration.
- **Risk: hidden behavior drift in sticky mounted surfaces.** Mitigation: extract state logic as-is first, then refactor names only after tests pass.
- **Risk: circular dependencies between page types and new helpers.** Mitigation: keep shared types in `src/views/app/reservations/types.ts` and avoid importing page components from helper modules.

## Ready-for-implementation verdict

Yes. The next extraction seams are clear, the file targets are concrete, and the plan is safe to implement incrementally with test checkpoints after each task.
