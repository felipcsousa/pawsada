# Onboarding Single Home Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make `/onboarding` the only setup home, while `/today` becomes a lightweight reminder that routes incomplete users back to onboarding.

**Architecture:** Keep onboarding status and progress logic centralized in `src/domains/onboarding`, make the route experience the single source of setup UX, and remove dashboard modal ownership from `/today` and protected app providers. Update step navigation so resume and exit paths always point to `/onboarding` instead of embedding onboarding in operational pages.

**Tech Stack:** Next.js App Router, React, TypeScript, Jest, Testing Library, shadcn/ui, existing onboarding Zustand/context state.

---

### Task 1: Lock the target route behavior with tests

**Files:**
- Modify: `src/views/onboarding/__tests__/OnboardingSetupScreen.test.tsx`
- Modify: `src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx`
- Create if needed: `app/(app)/onboarding/__tests__/page.test.tsx`

**Step 1: Write the failing tests**

- Add a test that verifies `/today` no longer presents onboarding as an embedded primary experience.
- Add or update a test that verifies the today CTA routes users to `/onboarding`.
- Add or update a test that verifies onboarding route remains the setup home.

**Step 2: Run the focused tests to verify they fail**

Run:
`npm test -- --testPathPattern="OnboardingSetupScreen|TodayDashboard|onboarding/page" --no-coverage`

Expected:
- At least one assertion fails because `/today` still behaves like a setup host or routes users incorrectly.

**Step 3: Make the minimal production changes needed later tasks depend on**

- Do not overreach in this task.
- Only change test scaffolding or mocks if necessary to reflect the approved product model.

**Step 4: Re-run the same focused tests**

Run:
`npm test -- --testPathPattern="OnboardingSetupScreen|TodayDashboard|onboarding/page" --no-coverage`

Expected:
- Tests still fail only on the intended product behavior gap, not on broken test setup.

**Step 5: Commit**

```bash
git add src/views/onboarding/__tests__/OnboardingSetupScreen.test.tsx src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx app/(app)/onboarding/__tests__/page.test.tsx
git commit -m "test: define single-home onboarding behavior"
```

### Task 2: Make `/onboarding` own the full setup experience

**Files:**
- Modify: `app/(app)/onboarding/page.tsx`
- Modify: `app/(app)/onboarding/loading.tsx`
- Modify: `src/views/onboarding/OnboardingSetupScreen.tsx`
- Modify if needed: `src/views/onboarding/Onboarding.tsx`

**Step 1: Write or update a failing test for onboarding-owned progress/readiness UI**

- Assert that the onboarding route still renders progress, checklist, blocked capabilities, and resume/publish-ready states.
- If coverage already exists, extend it for the final “single home” behavior.

**Step 2: Run the focused onboarding tests and confirm failure**

Run:
`npm test -- --testPathPattern="OnboardingSetupScreen|onboarding/page" --no-coverage`

Expected:
- A focused failing test confirms missing or incorrect route-owned behavior.

**Step 3: Implement the minimal onboarding route changes**

- Keep `/onboarding` as the route where setup state is explained and resumed.
- Ensure CTA copy and behavior reinforce that this is the only place to continue setup.
- Keep loading as a proper skeleton rather than a spinner.

**Step 4: Re-run the focused onboarding tests**

Run:
`npm test -- --testPathPattern="OnboardingSetupScreen|onboarding/page" --no-coverage`

Expected:
- Focused onboarding tests pass.

**Step 5: Commit**

```bash
git add app/(app)/onboarding/page.tsx app/(app)/onboarding/loading.tsx src/views/onboarding/OnboardingSetupScreen.tsx src/views/onboarding/Onboarding.tsx
git commit -m "feat: make onboarding route the setup home"
```

### Task 3: Move shared status rules fully into the onboarding domain

**Files:**
- Modify: `src/domains/onboarding/index.ts`
- Modify: `src/domains/onboarding/useOnboardingGate.ts`
- Create if needed: `src/domains/onboarding/status.ts`
- Modify: `src/contexts/OnboardingStatusContext.tsx`
- Modify or reduce legacy use: `src/lib/utils/onboardingMappers.ts`
- Test: `src/domains/onboarding/__tests__/useOnboardingGate.test.ts`

**Step 1: Write the failing test**

- Add a test that exercises whichever shared state or mapper currently still lives outside the onboarding domain.
- Assert the domain helper returns the canonical state needed by both `/onboarding` and `/today`.

**Step 2: Run the focused domain test to confirm failure**

Run:
`npm test -- --testPathPattern="useOnboardingGate|OnboardingStatusContext" --no-coverage`

Expected:
- Failure proves the shared model is not yet fully centralized.

**Step 3: Implement minimal domain centralization**

- Move shared progress/checklist/readiness derivation under `src/domains/onboarding/*`.
- Keep context focused on data fetching and hydration.
- Avoid new business logic under `src/lib`.

**Step 4: Re-run the focused domain tests**

Run:
`npm test -- --testPathPattern="useOnboardingGate|OnboardingStatusContext" --no-coverage`

Expected:
- Focused domain tests pass.

**Step 5: Commit**

```bash
git add src/domains/onboarding/index.ts src/domains/onboarding/useOnboardingGate.ts src/domains/onboarding/status.ts src/contexts/OnboardingStatusContext.tsx src/lib/utils/onboardingMappers.ts src/domains/onboarding/__tests__/useOnboardingGate.test.ts
git commit -m "refactor: centralize onboarding status rules"
```

### Task 4: Remove `/today` as a setup host

**Files:**
- Modify: `src/views/app/today/TodayPage.tsx`
- Modify: `src/contexts/OnboardingExperienceContext.tsx`
- Modify if needed: `app/(app)/(protected)/layout.tsx`
- Test: `src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx`

**Step 1: Write the failing test**

- Assert that incomplete users on `/today` see only a lightweight reminder/CTA.
- Assert there is no embedded onboarding checklist or automatic modal flow.

**Step 2: Run the focused today test to confirm failure**

Run:
`npm test -- --testPathPattern="TodayDashboard" --no-coverage`

Expected:
- Failure shows `/today` still owns too much setup UX.

**Step 3: Implement the minimal dashboard/provider changes**

- Replace the heavy onboarding surface with a simple banner.
- Route the CTA to `/onboarding`.
- Remove or neutralize auto-open modal logic from `OnboardingExperienceContext` and any protected-page host behavior.

**Step 4: Re-run the focused today tests**

Run:
`npm test -- --testPathPattern="TodayDashboard" --no-coverage`

Expected:
- Focused today tests pass.

**Step 5: Commit**

```bash
git add src/views/app/today/TodayPage.tsx src/contexts/OnboardingExperienceContext.tsx app/(app)/(protected)/layout.tsx src/views/app/__tests__/TodayDashboard.stayMutation.test.tsx
git commit -m "feat: route incomplete dashboard users to onboarding"
```

### Task 5: Update resume, save-and-exit, and setup entry points

**Files:**
- Modify: `src/views/onboarding/steps/Step1Identity.tsx`
- Modify: `src/views/onboarding/steps/Step2Species.tsx`
- Modify: `src/views/onboarding/steps/Step3Requirements.tsx`
- Modify if needed: `src/views/settings/PublicPageSettings.tsx`
- Modify if needed: any setup CTA references found during implementation
- Test: relevant onboarding step tests

**Step 1: Write the failing test**

- Assert that “continuar depois”, “salvar e sair”, or similar setup exits route back to `/onboarding` for resumption rather than treating `/today` as the setup host.

**Step 2: Run the focused step tests to confirm failure**

Run:
`npm test -- --testPathPattern="Step1Identity|Step2Species|Step3Requirements" --no-coverage`

Expected:
- Failure proves at least one step still exits toward `/today` in the old model.

**Step 3: Implement the minimal navigation changes**

- Update all setup continuation and resume entry points to target `/onboarding`.
- Keep operational destinations only for fully complete/published flows.

**Step 4: Re-run the focused step tests**

Run:
`npm test -- --testPathPattern="Step1Identity|Step2Species|Step3Requirements" --no-coverage`

Expected:
- Focused onboarding step tests pass.

**Step 5: Commit**

```bash
git add src/views/onboarding/steps/Step1Identity.tsx src/views/onboarding/steps/Step2Species.tsx src/views/onboarding/steps/Step3Requirements.tsx src/views/settings/PublicPageSettings.tsx
git commit -m "feat: keep onboarding resume flows on the onboarding route"
```

### Task 6: Final verification and publish readiness

**Files:**
- Verify all modified files above
- Verify docs: `docs/plans/2026-05-07-onboarding-single-home-design.md`, `docs/plans/2026-05-07-onboarding-single-home.md`

**Step 1: Run the full test suite**

Run:
`npm run test`

Expected:
- All suites pass.

**Step 2: Run lint**

Run:
`npm run lint`

Expected:
- No errors. Existing warnings may remain only if unchanged.

**Step 3: Run the production build**

Run:
`npm run build`

Expected:
- Build succeeds and `/onboarding` is emitted as a valid route.

**Step 4: Review the final diff**

Run:
`git status -sb && git diff --stat origin/main...HEAD`

Expected:
- Diff contains only the intended onboarding simplification.

**Step 5: Commit**

```bash
git add .
git commit -m "feat: simplify onboarding around a single route"
```
