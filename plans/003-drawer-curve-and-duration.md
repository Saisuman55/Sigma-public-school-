# 003 — Standardize Mobile Drawer Curve & Duration (420ms iOS Drawer Curve)

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: HIGH
- **Category**: Interruptibility & Easing
- **Estimated scope**: 1 file (`src/app/globals.css`)

## Problem

The mobile navigation `<dialog data-sheet-dialog>` uses `520ms` (exceeding the `500ms` drawer budget) and a non-standard `--ease-drawer` curve:

```css
/* src/app/globals.css:20,103-109 — current */
--ease-drawer: cubic-bezier(0.25, 1, 0.35, 1);

dialog[data-sheet-dialog]:modal {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 420ms var(--ease-drawer),
    transform 520ms var(--ease-drawer);
}
```

## Target

```css
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);

dialog[data-sheet-dialog]:modal {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 320ms var(--ease-drawer),
    transform 420ms var(--ease-drawer);
}
```

## Repo conventions to follow

- Drawer token `--ease-drawer` lives in `:root` in `src/app/globals.css:20`.
- Mobile drawer `<Sheet>` in `src/components/ui/sheet.tsx:77` attaches `data-sheet-dialog` to `<dialog>`.

## Steps

1. In `src/app/globals.css:20`, change `--ease-drawer` to `cubic-bezier(0.32, 0.72, 0, 1);`.
2. In `src/app/globals.css:106-108`, change `opacity` transition to `320ms var(--ease-drawer)` and `transform` transition to `420ms var(--ease-drawer)`.

## Boundaries

- Do NOT modify `src/components/ui/sheet.tsx` backdrop pointer-outside close logic.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**:
  - At `390×844` mobile viewport, tap the hamburger menu in `Header`: the drawer slides in smoothly over `420ms` with the iOS deceleration curve and settles crisply.
  - Set DevTools Animations playback to 10% and confirm zero overshoot and clean deceleration.
- **Done when**: `--ease-drawer` is `cubic-bezier(0.32, 0.72, 0, 1)` and drawer `transform` duration is `420ms`.
