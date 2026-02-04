## 2024-05-23 - Accessible Progress Indicators
**Learning:** Visual progress bars in sidebars are often invisible to screen readers, leaving them unaware of form completion status.
**Action:** Always wrap progress bars in `role="progressbar"` with explicit `aria-valuenow` and `aria-label`. Use `aria-current="step"` for the active step and add hidden text (e.g., "Concluído") for completed steps to ensure non-visual users share the same context as sighted users.
