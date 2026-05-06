# Color Scales Reference

Canonical reference for the design system's color scales. Source of truth is `src/index.css` (CSS custom properties) mapped through `tailwind.config.ts`.

---

## Brand Scale

Hue: 351 (warm red/coral). Vibrant and friendly, inspired by Airbnb's palette.

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 50 | `--brand-50` | `351 100% 98%` | `bg-brand-50` | Lightest brand tint; secondary backgrounds |
| 100 | `--brand-100` | `351 90% 96%` | `bg-brand-100` | Subtle brand backgrounds, accent fills |
| 200 | `--brand-200` | `351 88% 91%` | `bg-brand-200` | Hover states on light backgrounds |
| 300 | `--brand-300` | `351 87% 82%` | `bg-brand-300` | Brand borders, light emphasis |
| 400 | `--brand-400` | `351 85% 72%` | `bg-brand-400` | Primary interactive color (links, focus rings) |
| 500 | `--brand-500` | `351 84% 67%` | `bg-brand-500` | Primary buttons, active states |
| 600 | `--brand-600` | `351 83% 61%` | `bg-brand-600` | Hovered primary buttons |
| 700 | `--brand-700` | `351 82% 52%` | `bg-brand-700` | Pressed/active brand states |
| 800 | `--brand-800` | `351 80% 40%` | `bg-brand-800` | Brand text on light backgrounds |
| 900 | `--brand-900` | `351 78% 28%` | `bg-brand-900` | Darkest brand; deep emphasis |

### Brand Usage Rules

- **Buttons**: Primary CTA uses `bg-brand-500` with `hover:bg-brand-600` and `active:bg-brand-700`.
- **Links**: Use `text-brand-500` or `text-brand-600` for interactive links.
- **Focus rings**: `focus-visible:ring-brand-400` (consistent with shadcn/ui `--ring`).
- **Accents**: Light backgrounds use `brand-50` through `brand-100`.

---

## Ink Scale (Neutral)

Hue: 210-220 with very low saturation (5-10%). True neutrals with a cool undertone.

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 50 | `--ink-50` | `210 5% 98%` | `bg-ink-50` | Page backgrounds, subtle surface tint |
| 100 | `--ink-100` | `214 5% 96%` | `bg-ink-100` | Card backgrounds in muted contexts |
| 200 | `--ink-200` | `214 5% 91%` | `bg-ink-200` | Borders, dividers (`--border` maps here) |
| 300 | `--ink-300` | `214 5% 69%` | `text-ink-300` | Placeholder text, disabled labels |
| 400 | `--ink-400` | `215 5% 47%` | `text-ink-400` | Secondary text, captions, helper text |
| 500 | `--ink-500` | `217 5% 44%` | `text-ink-500` | Body text (standard) |
| 600 | `--ink-600` | `220 5% 40%` | `text-ink-600` | Muted foreground (`--muted-foreground`) |
| 700 | `--ink-700` | `220 6% 32%` | `text-ink-700` | Emphasized secondary text |
| 800 | `--ink-800` | `220 7% 24%` | `text-ink-800` | Headings on light surfaces |
| 900 | `--ink-900` | `220 8% 15%` | `text-ink-900` | Primary text (`--foreground`) |
| 950 | `--ink-950` | `220 10% 8%` | `text-ink-950` | Maximum contrast text |

### Ink Usage Rules

- **Text hierarchy**: 900 for primary, 500-600 for body, 300-400 for secondary/placeholder.
- **Borders**: `border-ink-200` is the default (`--border`).
- **Backgrounds**: `ink-50` for subtle tinted surfaces; `ink-100` for slightly elevated surfaces.
- **Calendar hover**: Day cells use `hover:bg-ink-50` for current-month, `bg-ink-50/40` for out-of-month.

---

## Feedback Colors

Three-stop scales (300/500/700) for each semantic color. `DEFAULT` maps to the base CSS variable (same as 500).

### Success

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 300 | `--success-300` | `158 64% 72%` | `bg-success-300` | Success backgrounds, light fills |
| 500 | `--success-500` | `158 64% 52%` | `bg-success-500` | Success icons, badges, toasts |
| 700 | `--success-700` | `158 64% 35%` | `text-success-700` | Success text on light backgrounds |

### Warning

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 300 | `--warning-300` | `32 95% 71%` | `bg-warning-300` | Warning backgrounds, light fills |
| 500 | `--warning-500` | `32 95% 51%` | `bg-warning-500` | Warning icons, badges, toasts |
| 700 | `--warning-700` | `32 95% 35%` | `text-warning-700` | Warning text on light backgrounds |

### Danger

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 300 | `--danger-300` | `4 90% 78%` | `bg-danger-300` | Danger backgrounds, light fills |
| 500 | `--danger-500` | `4 90% 58%` | `bg-danger-500` | Danger icons, error states, destructive buttons |
| 700 | `--danger-700` | `4 90% 40%` | `text-danger-700` | Danger text on light backgrounds |

### Info

| Scale | CSS Variable | HSL Value | Tailwind Class | Intended Usage |
|-------|-------------|-----------|----------------|----------------|
| 300 | `--info-300` | `217 89% 84%` | `bg-info-300` | Info backgrounds, light fills |
| 500 | `--info-500` | `217 89% 64%` | `bg-info-500` | Info icons, badges, toasts |
| 700 | `--info-700` | `217 89% 44%` | `text-info-700` | Info text on light backgrounds |

### Feedback Usage Rules

- **Three-stop pattern**: Use `300` for backgrounds/fills, `500` for icons/badges/DEFAULT, `700` for text on light surfaces.
- **Alerts/Banners**: `bg-*-300` with `text-*-700` for accessible contrast.
- **Toasts**: `bg-*-500` with white text for high visibility.
- **Destructive actions**: shadcn `destructive` variant maps to `--danger`.
- **Never** use feedback colors as decorative or brand elements.

---

## Semantic Token Mapping

These tokens in `src/index.css` compose the above scales into semantic roles consumed by shadcn/ui components:

| Semantic Token | Mapped To | Used By |
|---------------|-----------|---------|
| `--background` | `--surface` | Page background |
| `--foreground` | `--ink-900` | Primary text |
| `--primary` | `--brand-400` | Primary interactive elements |
| `--secondary` | `--brand-50` | Secondary surfaces |
| `--muted` | `--surface-alt` | Muted backgrounds |
| `--muted-foreground` | `--ink-600` | Muted text |
| `--accent` | `--brand-100` | Accent surfaces |
| `--destructive` | `--danger` | Destructive actions |
| `--border` | `--ink-200` | Default borders |
| `--ring` | `--brand-400` | Focus rings |

---

## State-to-Color Mapping

| UI State | Scale | Example |
|----------|-------|---------|
| Default (idle) | Brand 500 | `bg-brand-500` |
| Hover | Brand 600 | `hover:bg-brand-600` |
| Active/Pressed | Brand 700 | `active:bg-brand-700` |
| Focus ring | Brand 400 | `focus-visible:ring-brand-400` |
| Disabled | Ink 300 text, Ink 100 bg | `text-ink-300 bg-ink-100` |
| Selected (highlight) | Brand 500 bg | `bg-brand-500 text-white` |
| Error | Danger 500 | `border-danger-500` or `text-danger-500` |
| Success | Success 500 | `text-success-500` |

---

## Maintenance

When adding or modifying scales:
1. Define CSS custom properties in `src/index.css` under `:root`.
2. Mirror the additions in `tailwind.config.ts` under `theme.extend.colors`.
3. Update this document to reflect the change.
4. Verify contrast ratios (minimum WCAG AA: 4.5:1 for text, 3:1 for large text/UI).
