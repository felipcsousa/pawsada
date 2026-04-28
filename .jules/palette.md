## 2024-05-23 - Accessible Progress Indicators
**Learning:** Visual progress bars in sidebars are often invisible to screen readers, leaving them unaware of form completion status.
**Action:** Always wrap progress bars in `role="progressbar"` with explicit `aria-valuenow` and `aria-label`. Use `aria-current="step"` for the active step and add hidden text (e.g., "Concluído") for completed steps to ensure non-visual users share the same context as sighted users.

## 2024-05-23 - Search Input Accessibility & Delight
**Learning:** Search inputs often lack visible labels for aesthetic reasons (relying on placeholders), which fails accessibility standards. Adding a clear button is a low-effort "delight" feature that significantly improves usability on both desktop and mobile.
**Action:** Always ensure search inputs have `aria-label` if no visible label exists, and implement a clear button (`X`) that appears when the input has a value to allow easy resetting.

## 2024-05-24 - Language Consistency in ARIA Labels
**Learning:** Hardcoded English `aria-label` attributes in a non-English application (e.g., "Open menu" vs. "Abrir menu") create a jarring experience for screen reader users, breaking the "Language of Parts" principle.
**Action:** Always verify that `aria-label` and `aria-description` text matches the application's primary language or the user's current locale to ensure a seamless and understandable experience.

## 2024-05-24 - Loading States with Radix Slot
**Learning:** When adding features like loading spinners to components using Radix UI's `Slot` (via `asChild`), injecting the spinner as a sibling to `{children}` causes a runtime error because `Slot` expects a single React element child.
**Action:** Conditionally render the spinner only when `asChild` is false, or wrap the content in a single element if possible (though wrapping defeats some `asChild` purposes). For `Button` specifically, disable the loading spinner visualization when `asChild` is true to maintain stability.

## 2026-02-14 - AutoComplete Attributes for Security & UX
**Learning:** Missing `autoComplete` attributes on authentication forms frustrate users who rely on password managers and browser autofill, and can be a security risk if users choose weaker passwords to avoid typing.
**Action:** Always explicitly define `autoComplete` attributes (e.g., `username`, `current-password`, `new-password`, `email`) on all authentication-related inputs to ensure seamless integration with password managers and assistive technologies.

## 2024-05-24 - Semantic Selection with Buttons
**Learning:** Groups of buttons acting as a single-selection control (like species or wing selection) should use `aria-pressed` to indicate the active state, rather than relying solely on visual cues like border colors.
**Action:** Add `aria-pressed={isSelected}` to buttons in selection groups and ensure icon-only buttons (like counters) always have a descriptive `aria-label`.

## 2024-05-25 - Custom Inputs and Standard Attributes
**Learning:** Custom input components (`AuthField`) often forget to forward crucial standard attributes like `autoComplete`, breaking password manager integration.
**Action:** Always ensure custom input wrappers expose `autoComplete` (and other standard attributes) in their prop interface to support browser autofill and accessibility tools.

## 2026-02-26 - Accessible Card Interactions
**Learning:** Interactive list items implemented as `div`s with `onClick` are inaccessible to keyboard and screen reader users, violating fundamental accessibility principles.
**Action:** Always implement interactive cards as `<button>` elements (or `<a>` if navigation), ensuring proper focus management and semantic roles, and provide descriptive `aria-label` content for context.

## 2026-04-15 - Accessible Toggles and Drawers
**Learning:** Buttons that act as single-selection toggles (like filters) or buttons that open/close drawers (like 'Mais' menus) need semantic state context to be accessible. Sighted users rely on visual cues (colors, popups), but screen readers need explicit ARIA states.
**Action:** Always add `aria-pressed={isActive}` to toggleable filter buttons and `aria-expanded={isOpen}` to buttons that trigger collapsible content or drawers.

## 2024-05-27 - AutoComplete for Standard Inputs
**Learning:** Missing `autoComplete` attributes on standard form fields (like name, phone, and email) force users to manually type repetitive information, especially on mobile devices.
**Action:** Always add standard `autoComplete` attributes (e.g., `name`, `tel`, `email`) to inputs collecting user data to align with WCAG 1.3.5 (Identify Input Purpose) and provide a smoother user experience.

## 2024-05-18 - Accessibility: Form Input Purpose
**Learning:** WCAG 1.3.5 (Identify Input Purpose) requires forms to programmaticly declare the type of user information they collect. Using `autoComplete` attributes (like `name`, `tel`, `email`) on inputs (e.g., in `ReservationWidget` and `EditClientDialog`) improves usability for users relying on assistive technology and autofill capabilities.
**Action:** Always include relevant `autoComplete` attributes on `Input` components collecting user contact and identity information. Ensure `type="tel"` is also used for phone numbers to show the correct virtual keyboard.
