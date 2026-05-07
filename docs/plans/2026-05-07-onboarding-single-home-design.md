# Onboarding Single Home Design

**Date:** 2026-05-07

## Goal

Make `/onboarding` the only setup home for incomplete accounts, so users never need to understand two different onboarding surfaces.

## Decision

- `/onboarding` becomes the primary and persistent setup workspace.
- `/today` stops hosting onboarding as a modal or full checklist experience.
- `/today` may show a lightweight banner with a single CTA to `/onboarding` while setup is incomplete.
- Progress, checklist, blocked capabilities, resume state, and publish-ready guidance all live in `/onboarding`.

## Why this is the right simplification

The previous split flow asks users to learn two models at once: a route named onboarding that redirects away, and a dashboard modal/banner that actually contains setup. That increases ambiguity at the exact moment the user needs confidence. A single setup home reduces cognitive load, clarifies what is still pending, and makes “continue later” easy to understand.

## Product behavior

### Incomplete account
- Visiting `/onboarding` shows setup directly.
- Visiting `/today` shows operational content plus a simple banner that says setup is still pending and links to `/onboarding`.
- Setup-related entry points elsewhere in the app should route to `/onboarding`.

### Ready to publish
- `/onboarding` shows the final readiness state and the publish action or guidance.
- `/today` no longer mirrors that readiness UI.

### Published account
- `/onboarding` can show a short “configuração concluída” state with CTA to `/today`, or redirect if that becomes preferable later.

## UX principles

- One mental model: “to finish setup, go to `/onboarding`.”
- No duplicate checklist between dashboard and onboarding route.
- No onboarding modal auto-opening from protected routes.
- Copy stays professional, welcoming, and direct.
- Loading for `/onboarding` uses a skeleton matching the final hierarchy.

## Technical direction

- Keep shared onboarding status/progress logic under `src/domains/onboarding/*`.
- Reduce `TodayPage` responsibility to showing a minimal incomplete-setup reminder.
- Remove or neutralize `OnboardingExperienceContext` behavior that auto-hosts onboarding in `/today`.
- Update step exit/resume flows so “continue later” and “resume setup” point back to `/onboarding`.

## Risks

- Existing modal wiring may still be referenced by protected layouts or settings surfaces.
- Step components currently send users back to `/today`; those routes need coordinated updates.
- Publish-related messaging may still be duplicated outside onboarding unless tightened deliberately.

## Success criteria

- Users have exactly one obvious place to finish setup.
- `/today` no longer feels like the primary setup surface.
- The onboarding route owns the full progress narrative from incomplete to publish-ready.
