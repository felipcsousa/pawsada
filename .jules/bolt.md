## 2024-05-23 - [Scroll Event Optimization]
**Learning:** Scroll event listeners on the main thread can cause performance issues if they trigger state updates or expensive calculations on every pixel scroll.
**Action:** Always use `requestAnimationFrame` to throttle scroll handlers and `{ passive: true }` to allow the browser to optimize scrolling.

## 2024-05-24 - [Debounce Search Inputs]
**Learning:** Search inputs bound directly to `useQuery` keys trigger excessive API calls on every keystroke, causing server strain and potential UI jank.
**Action:** Always wrap search state with a `useDebounce` hook before passing it to data fetching hooks like `useQuery`.

## 2024-05-24 - [Lazy Loading Dialogs with Animation]
**Learning:** To lazy load heavy dialogs (like Drawers/Sheets) while preserving closing animations, use a `hasOpened` state. Load the component when it first opens, and keep it mounted (but hidden via `open={false}`) afterwards.
**Action:** Use `dynamic` import + `(isOpen || hasOpened) && <Dialog open={isOpen} ... />` pattern for heavy interactive components.

## 2026-02-24 - [Responsive Rendering Optimization]
**Learning:** Rendering both mobile and desktop components and hiding one with CSS (`md:hidden`) bloats the DOM, increasing initial load and reconciliation time.
**Action:** Use a `useIsMobileNullable` hook that returns `undefined` during SSR (rendering both hidden to ensure hydration matches) and `true/false` after hydration (rendering only the active component).
