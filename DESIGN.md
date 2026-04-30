---
version: alpha
name: Pawsada
description: Mobile-first hospitality operations UI for pet hotels with friendly warmth, operational clarity, and reusable surface patterns.
colors:
  primary: "#F47B8D"
  primary-strong: "#EE4962"
  primary-soft: "#FEECEE"
  surface: "#FFFFFF"
  surface-alt: "#F1F2F4"
  ink: "#232529"
  ink-muted: "#61646B"
  ink-subtle: "#72777E"
  border: "#E7E8E9"
  success: "#36D399"
  warning: "#F98A0B"
  danger: "#F44034"
  danger-strong: "#C62828"
  info: "#5190F5"
  sidebar: "#192234"
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.01em
  section-title:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.25
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.08em
rounded:
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
  page-mobile-x: 16px
  page-desktop-x: 32px
  content-bottom-mobile: 96px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.xl}"
    height: 44px
    padding: 16px
  button-primary-hover:
    backgroundColor: "{colors.primary-strong}"
  button-secondary:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.xl}"
    height: 44px
    padding: 16px
  button-ghost:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.xl}"
    height: 44px
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: 24px
  badge:
    backgroundColor: "{colors.surface-alt}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  drawer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: 24px
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: 24px
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: 24px
  toast:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 24px
  skeleton:
    backgroundColor: "{colors.surface-alt}"
    rounded: "{rounded.2xl}"
  text-support:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 4px
  text-meta:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-subtle}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.md}"
    padding: 4px
  danger-scrim:
    backgroundColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: 4px
  divider:
    backgroundColor: "{colors.border}"
    rounded: "{rounded.full}"
    height: 1px
    width: 100px
  badge-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-danger:
    backgroundColor: "{colors.danger-strong}"
    textColor: "{colors.surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  badge-info:
    backgroundColor: "{colors.info}"
    textColor: "{colors.ink}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px
  sidebar-shell:
    backgroundColor: "{colors.sidebar}"
    textColor: "{colors.surface}"
    rounded: "{rounded.2xl}"
    padding: 24px
---

# Pawsada Design System

## Overview

Pawsada is an operational product for pet hotels. The interface should feel calm, trustworthy, and efficient under daily workload, while still preserving a warm and human tone that fits animal care.

The visual system is mobile-first, because many critical actions happen while staff are moving through the operation. Surfaces should feel thumb-friendly and forgiving, layouts should favor clear hierarchy over density on small screens, and key actions should remain obvious without shouting.

The brand accent is friendly and recognizable, but it is not the main source of structure. Hierarchy comes first from typography, spacing, borders, and surface contrast. Use accent color to highlight the primary action, active state, or critical point of focus on a screen, not as decoration.

The voice is always professional, welcoming, and direct. Use the controlled vocabulary already established in the product: `Tutor`, `Pet`, `Ala`, `Vagas` or `Ocupação`, `Pedido` or `Reserva`, and `Diária` or `Valor`.

## Colors

The palette combines near-white surfaces, neutral ink tones, and a single warm brand accent. This should make the product feel organized and approachable rather than clinical or playful.

- **Primary (`#F47B8D`)** is the main brand action color. Use it for the primary CTA, selected states, focus rings, and critical highlights that need immediate recognition.
- **Primary Strong (`#EE4962`)** is reserved for hover or pressed states of primary actions, not for creating a second accent family.
- **Primary Soft (`#FEECEE`)** is the low-emphasis companion to the brand color. Use it for secondary emphasis, soft highlights, and gentle contextual surfaces.
- **Surface (`#FFFFFF`)** is the default foundation for cards, drawers, dialogs, forms, and content panels.
- **Surface Alt (`#F1F2F4`)** is the neutral layer for muted sections, skeletons, ghost interactions, and supporting backgrounds.
- **Ink (`#232529`)** is the primary text color for titles, labels, and dense operational content.
- **Ink Muted (`#61646B`)** and **Ink Subtle (`#72777E`)** support metadata, hints, helper copy, and secondary UI chrome.
- **Border (`#E7E8E9`)** defines structure quietly. Prefer borders and subtle contrast over heavy shadow.
- **Success, Warning, Danger, and Info** exist for system meaning, not decoration.
- **Sidebar (`#192234`)** is a deliberate dark exception used for the desktop navigation shell.

Color usage rules:

- Keep each screen visually anchored by neutrals and use the brand accent sparingly.
- New surfaces should reuse `surface`, `surface-alt`, and `border` before inventing new tonal steps.
- System feedback must stay semantic and readable; do not recolor success, warning, or destructive states to match the brand.
- New text and component combinations must meet WCAG AA contrast at minimum.

## Typography

Typography should communicate order and confidence before personality. The default typeface is **Inter**, used consistently across product UI.

- **Headline levels** carry page identity and major section hierarchy. They should feel compact and decisive, with slightly tightened tracking.
- **Body levels** are optimized for operational reading and form completion rather than editorial richness.
- **Label levels** support controls, KPI cards, chips, and dense metadata. These should stay crisp and slightly stronger than body text.
- **Label Caps** are reserved for eyebrow labels, compact metadata, and small category headers where a technical, structured tone is useful.

Typography rules:

- Prefer a small set of repeated text roles instead of ad-hoc font-size changes.
- Let page titles, section titles, and labels do most of the hierarchy work before adding color.
- Use tabular numerals for metrics, counts, dates, and operational values when alignment matters.
- Avoid overly large hero typography inside logged-in workflows; the product tone is operational, not promotional.

## Layout

Pawsada uses a mobile-first layout model with clear spacing rhythm and resilient safe-area handling.

- The default spacing scale follows 4, 8, 12, 16, 24, 32, 48, and 64.
- Mobile pages generally use `16px` horizontal padding.
- Wider authenticated layouts move to `32px` horizontal padding and larger gaps.
- Main mobile content should reserve bottom space for fixed navigation and actions. Use the equivalent of `pb-24` or more when bottom navigation is present.
- The primary shell pattern is compact cards on mobile and wider panels, grids, or tables on desktop.

Layout rules:

- On mobile, favor vertical flow, stacked cards, and large touch-friendly sections over dense multi-column arrangements.
- On desktop, use width and side panels to preserve context rather than inflating every element.
- When a page has a skeleton state, the skeleton must mirror the hierarchy and footprint of the final layout.
- Avoid horizontal overflow in critical operational screens.
- Respect safe areas for fixed or edge-aligned content.

## Elevation & Depth

Depth in Pawsada is intentionally restrained. The UI should feel layered enough to be legible, but not glossy or ornamental.

- Primary hierarchy comes from surface contrast, borders, spacing, and content grouping.
- Shadows are soft and short-range, used mainly to clarify clickability or floating context.
- Use stronger elevation only for overlay surfaces such as dialogs, sheets, drawers, and toast notifications.

Depth rules:

- Prefer subtle shadow plus border over heavy blur.
- Do not stack multiple elevated effects on the same component unless the state change truly needs it.
- Floating elements must keep a predictable z-order. Toasts sit above all app chrome; bottom navigation sits above page content; sticky CTAs and FABs should never create visual conflict.

## Shapes

The shape language is soft, modern, and systematic. Corners are rounded enough to feel welcoming, but still structured for professional operations.

- Primitive controls stay consistent across contexts.
- Containers define local shape context through their own radius and padding.
- Nested surfaces should follow the rule `inner radius = outer radius - padding` whenever possible.

Shape rules:

- Inputs and small controls default to `12px` rounding.
- Standard buttons default to `20px` rounding.
- Large cards, sheets, dialogs, and drawers typically use `24px` rounding.
- Prominent hero-like or oversized containers may extend to `32px` rounding.
- Fully pill-shaped controls, chips, and badges use `9999px` rounding.
- Do not flatten primitives just because they are inside a larger rounded container.

## Components

### Buttons

Buttons are the clearest place where the brand accent should appear.

- Use the primary button for the single most important action in a region.
- Use soft secondary or ghost treatments for supporting actions.
- Keep interactive targets at least `44x44px` whenever practical, especially on mobile.
- Icon-only buttons must still expose an accessible name.

### Inputs and Forms

- Form fields should feel quiet and dependable: white surface, soft border, strong focus ring, explicit labels.
- Prefer labels over placeholder-only instructions.
- Error copy must explain what is wrong and, when possible, what to do next.
- Validation language should stay direct and non-technical.

### Cards and KPI Blocks

- Cards are the main grouping unit for mobile and dashboard-like content.
- KPI cards should combine concise labels, bold numeric value, and brief contextual support text.
- Use borders and spacing to separate information before resorting to tinted backgrounds.

### Drawers, Sheets, and Dialogs

- On mobile, use `Drawer` as the default overlay surface for forms, details, confirmations, and quick selections.
- On desktop, use `Sheet` for detail and editing workflows that should preserve page context.
- On desktop, use `Dialog` for confirmations, destructive actions, and short focused decisions.
- `ResponsiveSurface` should converge on this rule set. If implementation lags behind the rule, the rule still stands for new work.
- Drawer content should prioritize a scrollable body with stable header and footer actions.

### Lists, Tables, and Detail Views

- Dense operational domains should prefer card stacks on mobile and table or panel-detail patterns on desktop.
- Detail flows should preserve context where possible instead of forcing full-page mode switches.
- Filters should remain compact, readable, and operable with thumbs first.

### Loading States

- Use `Skeleton` for authenticated loading states.
- Skeletons must mirror the final visual hierarchy, spacing, and block sizes.
- Generic spinners are a legacy fallback, not the preferred design pattern for new work.

### Toasts and Feedback

- Toasts should feel lightweight but visible, with clear language and no emojis.
- Use complete sentences for confirmations.
- Destructive feedback should be unmistakable, but still concise.
- Toasts must remain above all other fixed UI.

### Accessibility and Interaction

- Maintain visible focus states.
- Use `aria-pressed` for toggle-like chips and segmented controls.
- Preserve minimum touch targets of `44x44px`.
- Do not rely on color alone to express state or urgency.

### Current vs Target Guidance

- **Primary buttons:** the canonical `button-primary` token uses ink text on the brand-filled background to meet WCAG AA contrast. Code primitives that still render white text should be updated to match this token.
- **Responsive surfaces:** current code includes a `ResponsiveSurface` abstraction, but desktop behavior still resolves to `Dialog` only. The target rule remains mobile `Drawer`, desktop `Sheet` for detail or edit flows, and desktop `Dialog` for confirmations or short decisions. When the abstraction cannot express that correctly, use `Drawer`, `Sheet`, or `Dialog` directly.
- **Loading states:** some legacy surfaces still use spinner-style loading. The target rule for authenticated product pages is layout-mirroring skeletons.

## Do's and Don'ts

- Do use the brand accent for the primary action or active state that matters most on a screen.
- Do keep most surfaces neutral and let spacing and typography carry structure.
- Do use `Drawer` on mobile and `Sheet` or `Dialog` on desktop according to interaction type.
- Do mirror the final layout when building loading skeletons.
- Do follow the controlled vocabulary and the tone `Profissional, Acolhedor e Direto`.
- Do reuse existing tokens before creating new ones.
- Don't use emojis in toasts, system titles, or operational messaging.
- Don't mix multiple competing accent colors on the same screen.
- Don't turn every secondary action into a brand-colored button.
- Don't replace explicit labels with placeholder-only forms.
- Don't stack more than two fixed mobile elements at the bottom of the viewport.
- Don't introduce arbitrary radius, spacing, or elevation values when an existing token already covers the need.
