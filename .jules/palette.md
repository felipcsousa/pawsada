## 2024-05-23 - Accessibility in React Hook Form
**Learning:** `react-hook-form` with Zod resolver does not automatically apply ARIA attributes for validation states.
**Action:** Manually add `aria-invalid={!!errors.field}` and `aria-describedby` pointing to the error message ID on all inputs.
