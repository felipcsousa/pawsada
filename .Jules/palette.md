## 2024-05-23 - Accessibility Association Pattern
**Learning:** Linking inputs to error messages using `aria-describedby` is crucial for screen reader users to understand validation failures immediately.
**Action:** Always ensure form field components (like `AuthField`) accept an error prop and dynamically render `aria-describedby` pointing to the error element's ID.

## 2024-05-23 - Password Visibility Toggle
**Learning:** Adding a "Show Password" toggle significantly improves usability by preventing typing errors, but it introduces accessibility challenges (tab order, aria-labels).
**Action:** When implementing password toggles, ensure the button is `type="button"`, has dynamic `aria-label` ("Show password"/"Hide password"), and the input has `padding-right` to prevent text overlap.
