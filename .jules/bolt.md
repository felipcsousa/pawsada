## 2024-05-23 - [Scroll Event Optimization]
**Learning:** Scroll event listeners on the main thread can cause performance issues if they trigger state updates or expensive calculations on every pixel scroll.
**Action:** Always use `requestAnimationFrame` to throttle scroll handlers and `{ passive: true }` to allow the browser to optimize scrolling.

## 2024-05-24 - [Debounce Search Inputs]
**Learning:** Search inputs bound directly to `useQuery` keys trigger excessive API calls on every keystroke, causing server strain and potential UI jank.
**Action:** Always wrap search state with a `useDebounce` hook before passing it to data fetching hooks like `useQuery`.
