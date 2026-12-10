# 004 — Replace Nuclear Reduced-Motion Override with Targeted Opacity-Preserving Rules

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 1 file (`src/app/globals.css`)

## Problem

`src/app/globals.css:69-80` applies a nuclear `0.01ms` override to every element, wiping out helpful `opacity` and `color` state transitions for reduced-motion users:

```css
/* src/app/globals.css:69-80 — current */
  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto;
    }
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
```

## Target

Drop positional/3D/infinite motion under `@media (prefers-reduced-motion: reduce)` while keeping gentle `150ms` `opacity` and `color` feedback:

```css
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  .animate-ambient-glow,
  .animate-slow-spin,
  .animate-rotate-3d,
  .animate-gentle-blink {
    animation: none !important;
  }

  .animate-fade-up,
  .animate-tab-enter {
    animation: sps-reduced-fade 150ms ease both;
  }

  dialog:modal,
  dialog[data-sheet-dialog]:modal {
    transform: none !important;
    transition: opacity 150ms ease;
  }
}

@keyframes sps-reduced-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

## Repo conventions to follow

- Exemplar: `src/components/ScrollToTopButton.tsx:25-31` checks `window.matchMedia("(prefers-reduced-motion: reduce)").matches` and switches scroll behavior without disabling the button's `opacity` transition.

## Steps

1. In `src/app/globals.css:69-80`, replace the `*, *::before, *::after` block inside `@media (prefers-reduced-motion: reduce)` with the targeted rules above and add `@keyframes sps-reduced-fade`.
2. Remove the duplicate `@media (prefers-reduced-motion: reduce)` block at `src/app/globals.css:228-235` by consolidating all reduced-motion rules into one place.

## Boundaries

- Do NOT remove `scroll-behavior: auto;` from `html` under `prefers-reduced-motion: reduce`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**:
  - In Chrome DevTools → Rendering → Emulate CSS media feature `prefers-reduced-motion: reduce`:
    - Open mobile drawer (`Header`), `AdmissionPopup`, and switch `/academics` tabs: elements fade gently in `150ms` with zero spatial slide/3D spin.
    - Hover buttons: color transitions still provide clear interactive feedback.
- **Done when**: Zero `* { transition-duration: 0.01ms }` rule remains and `prefers-reduced-motion` preserves `opacity`/`color` transitions while dropping movement.
