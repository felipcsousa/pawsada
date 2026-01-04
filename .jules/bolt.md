## 2024-05-23 - [Scroll Event Optimization]
**Learning:** Scroll event listeners on the main thread can cause performance issues if they trigger state updates or expensive calculations on every pixel scroll.
**Action:** Always use `requestAnimationFrame` to throttle scroll handlers and `{ passive: true }` to allow the browser to optimize scrolling.
