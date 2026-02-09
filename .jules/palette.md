## 2024-05-23 - Accessible Progress Indicators
**Learning:** Visual progress bars in sidebars are often invisible to screen readers, leaving them unaware of form completion status.
**Action:** Always wrap progress bars in `role="progressbar"` with explicit `aria-valuenow` and `aria-label`. Use `aria-current="step"` for the active step and add hidden text (e.g., "Concluído") for completed steps to ensure non-visual users share the same context as sighted users.

## 2024-05-23 - Search Input Accessibility & Delight
**Learning:** Search inputs often lack visible labels for aesthetic reasons (relying on placeholders), which fails accessibility standards. Adding a clear button is a low-effort "delight" feature that significantly improves usability on both desktop and mobile.
**Action:** Always ensure search inputs have `aria-label` if no visible label exists, and implement a clear button (`X`) that appears when the input has a value to allow easy resetting.

## 2024-05-24 - Language Consistency in ARIA Labels
**Learning:** Hardcoded English `aria-label` attributes in a non-English application (e.g., "Open menu" vs. "Abrir menu") create a jarring experience for screen reader users, breaking the "Language of Parts" principle.
**Action:** Always verify that `aria-label` and `aria-description` text matches the application's primary language or the user's current locale to ensure a seamless and understandable experience.
