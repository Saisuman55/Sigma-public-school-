# 007 — Remove Transitioned Blur Filters on Native Dialog Modals

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: LOW
- **Category**: Performance
- **Estimated scope**: 1 file (`src/app/globals.css`)

## Problem

`dialog:modal` and `dialog::backdrop` transition `filter: blur(4px)` and `backdrop-filter: blur(6px)`, which triggers extra paint/compositor work on Safari during modal open:

```css
/* src/app/globals.css:84-134 — current */
dialog:modal {
  overscroll-behavior: contain;
  opacity: 1;
  filter: blur(0px);
  transform: scale(1) translate3d(0, 0, 0);
  transition:
    opacity 360ms var(--ease-out-expo),
    filter 360ms var(--ease-out-expo),
    transform 420ms var(--ease-out-expo);
}

@starting-style {
  dialog:modal {
    opacity: 0;
    filter: blur(4px);
    transform: scale(0.95) translate3d(0, 12px, 0);
  }
}

dialog::backdrop {
  background: rgba(16, 43, 82, 0.52);
  backdrop-filter: blur(6px) saturate(140%);
  ...
  transition:
    opacity 360ms var(--ease-out-expo),
    backdrop-filter 360ms var(--ease-out-expo);
}
```

## Target

Transition only compositor-friendly `opacity` and `transform` (`240ms var(--ease-out)` for dialog, `200ms var(--ease-out)` for backdrop opacity), keeping static `backdrop-filter: blur(4px)` on `dialog::backdrop` without animating the blur radius:

```css
dialog:modal {
  overscroll-behavior: contain;
  opacity: 1;
  transform: scale(1) translate3d(0, 0, 0);
  transition:
    opacity 220ms var(--ease-out),
    transform 240ms var(--ease-out);
}

@starting-style {
  dialog:modal {
    opacity: 0;
    transform: scale(0.96) translate3d(0, 8px, 0);
  }
}

dialog::backdrop {
  background: rgba(16, 43, 82, 0.52);
  backdrop-filter: blur(4px);
  overflow: hidden;
  overscroll-behavior: contain;
  opacity: 1;
  transition: opacity 200ms var(--ease-out);
}

@starting-style {
  dialog::backdrop {
    opacity: 0;
  }
}
```

## Repo conventions to follow

- Shared modal rules live in `src/app/globals.css:83-134`.

## Steps

1. Update `dialog:modal`, `@starting-style dialog:modal`, `dialog::backdrop`, and `@starting-style dialog::backdrop` in `src/app/globals.css:83-134` to the target CSS above.

## Boundaries

- Do NOT modify `src/components/ui/dialog.tsx` or `src/components/AdmissionPopup.tsx`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**: Open `AdmissionPopup` on `/` and Lightbox on `/gallery` — modal materializes cleanly from `scale(0.96)` in `240ms` with zero frame drop.
- **Done when**: `filter: blur()` and `backdrop-filter` transitions are removed from `dialog:modal` and `dialog::backdrop`.
