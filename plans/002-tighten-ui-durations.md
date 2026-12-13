# 002 — Tighten UI Entrance, Tab & Accordion Durations Under 300ms

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: HIGH
- **Category**: Easing & duration / Interruptibility
- **Estimated scope**: 2 files (`src/app/globals.css`, `src/components/ui/accordion.tsx`)

## Problem

UI entrances and interactive controls exceed the `300ms` UI duration budget and feel sluggish:

```css
/* src/app/globals.css:169-177 — current */
.animate-fade-up {
  animation: sps-fade-up 850ms var(--ease-out-expo) both;
  will-change: transform, opacity;
}

.animate-tab-enter {
  animation: sps-tab-enter 440ms var(--ease-out-expo) both;
  will-change: transform, opacity;
}
```

```tsx
/* src/components/ui/accordion.tsx:57,65 — current */
"h-4 w-4 transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
"grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
```

## Target

- `.animate-fade-up`: `260ms var(--ease-out) both` (drop `will-change`).
- `.animate-tab-enter`: `180ms var(--ease-out) both` with `translate3d(0, 4px, 0)` (drop `will-change`).
- `AccordionItem`: `240ms var(--ease-out)` for both `ChevronDown` rotation and `grid-template-rows, opacity` transition.

## Repo conventions to follow

- Shared easing tokens in `src/app/globals.css` (`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` after Plan 005, or inline `var(--ease-out)` once Plan 005 is applied first).

## Steps

1. In `src/app/globals.css:169-177`, update `.animate-fade-up` to `animation: sps-fade-up 260ms var(--ease-out) both;` and `.animate-tab-enter` to `animation: sps-tab-enter 180ms var(--ease-out) both;`, removing `will-change: transform, opacity;` from both.
2. In `src/components/ui/accordion.tsx:57` and `:65`, replace `duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]` with `duration-[240ms] ease-[var(--ease-out)]`.

## Boundaries

- Do NOT change `Accordion` ARIA attributes (`aria-expanded`) or `TabsContent` conditional rendering.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**:
  - Rapidly click tabs on `/academics` and `/admissions`: panel content settles in `180ms` without feeling sluggish.
  - Rapidly toggle FAQ items on `/admissions`: chevron and height transition retarget smoothly in `240ms` without lagging behind clicks.
- **Done when**: All UI transitions/entrances in `globals.css` and `accordion.tsx` are `<= 260ms` using `var(--ease-out)`.
