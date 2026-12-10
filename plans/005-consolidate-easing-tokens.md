# 005 — Consolidate Easing Tokens (--ease-out & --ease-in-out)

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: MEDIUM
- **Category**: Cohesion & tokens
- **Estimated scope**: 5 files (`src/app/globals.css`, `src/app/page.tsx`, `src/app/about/page.tsx`, `src/components/ui/tabs.tsx`, `src/app/mandatory-public-disclosure/page.tsx`)

## Problem

Easing curves are duplicated inline across multiple components and `globals.css` uses `--ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1)` rather than the unified `--ease-out` token:

```css
/* src/app/globals.css:18-21 — current */
:root {
  --ease-out-expo: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-drawer: cubic-bezier(0.25, 1, 0.35, 1);
}
```

```tsx
/* src/components/ui/tabs.tsx:74 — current */
"transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]"
```

## Target

Define shared tokens in `:root` (`src/app/globals.css`) and reference `var(--ease-out)` everywhere:

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}
```

## Repo conventions to follow

- CSS custom properties in `:root` inside `src/app/globals.css`.
- Tailwind arbitrary easing syntax: `ease-[var(--ease-out)]`.

## Steps

1. In `src/app/globals.css:18-21`, define `--ease-out: cubic-bezier(0.23, 1, 0.32, 1);`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);`, and keep `--ease-out-expo: var(--ease-out);` as an alias if needed, updating internal `globals.css` references to `var(--ease-out)`.
2. Replace inline `ease-[cubic-bezier(0.22,1,0.36,1)]` and `ease-[cubic-bezier(0.23,1,0.32,1)]` in:
   - `src/components/ui/tabs.tsx:74`
   - `src/app/about/page.tsx:85,99`
   - `src/app/page.tsx:589,612,718,727`
   - `src/app/mandatory-public-disclosure/page.tsx:94`
   with `ease-[var(--ease-out)]`.

## Boundaries

- Do NOT alter colors, spacing, or border tokens.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `grep -rn "cubic-bezier(" src/` returns only the `:root` token definitions in `src/app/globals.css`; `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**: Trigger tabs, buttons, and card hovers — all UI interactions share the exact same crisp deceleration feel.
- **Done when**: Zero duplicated inline `cubic-bezier(...)` strings remain in `.tsx` files.
