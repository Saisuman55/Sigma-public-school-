# 006 — Gate Card Hover Transforms Behind Pointer-Fine Hover Media Query

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: MEDIUM
- **Category**: Physicality & accessibility (touch devices)
- **Estimated scope**: 3 files (`src/app/globals.css`, `src/app/page.tsx`, `src/app/about/page.tsx`)

## Problem

Interactive cards on `/` and `/about` apply `hover:-translate-y-1`, `hover:-translate-y-0.5`, and `group-hover:scale-[1.035]` unconditionally, which causes sticky hover states when tapped on touchscreens:

```tsx
/* src/app/page.tsx:589,718,727 — current */
<div className="... transition-[transform,border-color,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 ...">
<Link className="group ... hover:-translate-y-1 ...">
  <img className="... transition-transform duration-700 ... group-hover:scale-[1.035]" />
```

## Target

Gate hover-lift and image-scale transforms behind `@media (hover: hover) and (pointer: fine)` (e.g. a `.hover-lift-card` utility in `globals.css` or Tailwind `@media (hover: hover)` variant) and tighten image hover scale duration from `700ms` to `260ms var(--ease-out)`:

```css
@media (hover: hover) and (pointer: fine) {
  .sps-hover-lift:hover {
    transform: translate3d(0, -2px, 0);
  }
  .group:hover .sps-hover-zoom {
    transform: scale(1.03);
  }
}
```

## Repo conventions to follow

- Utility classes in `src/app/globals.css`.

## Steps

1. In `src/app/globals.css`, add the `@media (hover: hover) and (pointer: fine)` block with `.sps-hover-lift:hover` and `.group:hover .sps-hover-zoom`.
2. In `src/app/page.tsx:589,612,718,727` and `src/app/about/page.tsx:85,99`:
   - Replace `hover:-translate-y-1` / `hover:-translate-y-0.5` with `sps-hover-lift` and `duration-200`.
   - Replace `duration-700 ... group-hover:scale-[1.035]` with `duration-200 sps-hover-zoom`.

## Boundaries

- Keep border/color hover states intact.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**:
  - On desktop (`hover: hover` + `pointer: fine`), hovering cards gives a subtle `2px` lift in `200ms`.
  - In Chrome DevTools mobile device mode (`390×844`, touch enabled), tapping a card never leaves it stuck in a lifted `-translate-y` state.
- **Done when**: Hover transforms only activate on `(hover: hover) and (pointer: fine)`.
