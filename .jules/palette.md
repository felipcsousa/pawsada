## 2024-05-23 - Search Input Accessibility & Delight
**Learning:** Search inputs often lack visible labels for aesthetic reasons (relying on placeholders), which fails accessibility standards. Adding a clear button is a low-effort "delight" feature that significantly improves usability on both desktop and mobile.
**Action:** Always ensure search inputs have `aria-label` if no visible label exists, and implement a clear button (`X`) that appears when the input has a value to allow easy resetting.
