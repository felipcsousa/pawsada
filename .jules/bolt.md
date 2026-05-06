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

## 2025-02-28 - [Premature Loop Optimizations]
**Learning:** Replacing `Array.prototype.find()` inside a loop with a `Map` is usually an O(N*M) -> O(N+M) optimization. However, if building the `Map` requires expensive memory allocations (like generating date ranges with `eachDayOfInterval` and parsing dates), and the dataset is typically very small (e.g. 5-10 blocked periods), the overhead of building the Map will make the code slower and less readable than the original nested loop.
**Action:** When replacing `.find()` with a Map, verify that the Map keys already exist in the source data and can be extracted in O(1) time without intermediate allocations.

## 2025-03-05 - [Optimize date-fns parseISO Usage]
**Learning:** Calling `parseISO` from `date-fns` inside a loop (especially for tight iterations across matrices like calendar days) to extract ISO strings is significantly inefficient. Converting strings to Date objects back and forth consumes CPU.
**Action:** When working with ISO-8601 string dates (e.g. `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm:ss`), utilize string comparison and manipulation using `.substring(0, 10)` rather than executing `parseISO()` to fetch the day representation. This preserves memory and eliminates costly time conversions inside iteration loops.
## 2024-05-25 - [Optimize date-fns parseISO Usage in nested loop]
**Learning:** Using `parseISO` inside O(N*M) loops creates a major performance bottleneck due to excessive Date object instantiation and string parsing. ISO 8601 strings (`YYYY-MM-DD`) can be correctly compared lexicographically (A >= B).
**Action:** Hoist `Date.now()` and utilize string-based comparisons via `.substring(0, 10)` instead of heavy date parsing libraries inside matrix loops.
## 2025-02-28 - Consolidate chained array methods for multiple metrics
**Learning:** Computing multiple derived metrics from a single array using sequential, chained array methods (e.g., executing `.filter()` followed by `.reduce()`, or running multiple independent `.filter()` operations on the same array) is a common anti-pattern that creates unnecessary intermediate array allocations and inflates time complexity from O(N) to O(K*N) where K is the number of operations.
**Action:** Consolidate multiple passes into a single `for...of` loop or a single `.reduce()` pass.
## 2024-05-18 - Single Loop Over Derived Arrays
**Learning:** In React components or utility loops rendering large data sets (like the 42-day calendar grid in `src/views/app/calendar/utils.ts`), using chained `.filter()` or `.reduce()` calls on the same array inside the loop (e.g., executing them for each day) creates an O(K*N) bottleneck.
**Action:** Always refactor sequential derived array lookups inside heavy iterations into a single `for...of` loop to build all required lists and calculate all summary integers in a single O(N) pass per grid item. This drastically reduces CPU overhead when parsing reservation coverage for grids.

## 2024-05-03 - Consolidating multiple filter.length operations using reduce
**Learning:** Found a specific pattern in React `useMemo` hooks calculating dashboard counts where multiple independent `.filter(cond).length` operations were executed sequentially over the same large dataset (e.g., iterating `clients` to find `with_pets` count, then iterating again to find `recent` count).
**Action:** Consolidate sequential `.filter()` operations into a single loop (like `.reduce()` or `for...of`) when deriving multiple independent counts from the same dataset. This avoids creating unnecessary intermediate array allocations in memory and reduces time complexity from O(K*N) to O(N).
## 2026-05-05 - [Avoid intermediate array allocation using reduce]
**Learning:** Using `Array.prototype.filter(...).length` to count items inside a loop or frequently called memoized function causes an unnecessary O(N) allocation of an intermediate array which is immediately discarded, increasing garbage collection overhead.
**Action:** Use `Array.prototype.reduce((count, item) => ..., 0)` to count occurrences in a single pass without allocating a new array.
