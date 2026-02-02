## 2024-05-23 - Accessibility Association Pattern
**Learning:** Linking inputs to error messages using `aria-describedby` is crucial for screen reader users to understand validation failures immediately.
**Action:** Always ensure form field components (like `AuthField`) accept an error prop and dynamically render `aria-describedby` pointing to the error element's ID.

## 2024-05-23 - Password Visibility Toggle
**Learning:** Adding a "Show Password" toggle significantly improves usability by preventing typing errors, but it introduces accessibility challenges (tab order, aria-labels).
**Action:** When implementing password toggles, ensure the button is `type="button"`, has dynamic `aria-label` ("Show password"/"Hide password"), and the input has `padding-right` to prevent text overlap.

## 2025-05-23 - Toggle Button State
**Learning:** Buttons that act as toggles (like "Dog/Cat" selection) need explicit state indication for screen readers. Visual cues (color change) are insufficient.
**Action:** Add `aria-pressed={isSelected}` to toggle buttons to programmatically communicate their state.

## 2025-05-23 - Icon-Only Button Labels
**Learning:** Icon-only buttons (like "Delete") are invisible to screen readers without text labels.
**Action:** Always add `aria-label` to icon-only buttons, preferably including context (e.g., "Delete Wing A" instead of just "Delete").

## 2025-05-23 - Skip to Content Link
**Learning:** Single-page-like landing pages with fixed navbars trap keyboard users in the navigation, making it hard to reach the main content.
**Action:** Add a "Skip to Content" link (`sr-only focus:not-sr-only`) as the first element in the fixed navbar, pointing to a `<main id="main-content">` wrapper.

## 2025-05-24 - Dynamic Status Updates
**Learning:** Visual indicators that update dynamically (like password strength meters) must use `aria-live` to announce changes to screen readers.
**Action:** Add `aria-live="polite"` and `aria-atomic="true"` to status text containers, and hide purely visual representations (like progress bars) with `aria-hidden="true"`.

## 2025-05-25 - Responsive Button Duplication
**Learning:** When using separate buttons for mobile (FAB) and desktop (text), the mobile icon-only version often lacks the accessible name present in the desktop version.
**Action:** Ensure mobile-only FABs have `aria-label` matching the text content of their desktop counterparts to maintain consistent accessibility.
