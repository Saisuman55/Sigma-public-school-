# Animation Improvement Plans (`plans/`)

Generated from `/improve-animations` audit at commit `378382d`.  
All plans follow Emil Kowalski's motion engineering philosophy and target zero new dependencies.

## Plan Index

| # | Plan | Severity | Category | Status |
| :--- | :--- | :--- | :--- | :--- |
| `001` | [Calm FloatingQuickActions](./001-calm-floating-quick-actions.md) | HIGH | Purpose & frequency / Performance | DONE |
| `002` | [Tighten UI Entrance, Tab & Accordion Durations](./002-tighten-ui-durations.md) | HIGH | Easing & duration / Interruptibility | DONE |
| `003` | [Standardize Mobile Drawer Curve & Duration](./003-drawer-curve-and-duration.md) | HIGH | Interruptibility & Easing | DONE |
| `004` | [Replace Nuclear Reduced-Motion Override](./004-targeted-reduced-motion.md) | MEDIUM | Accessibility | DONE |
| `005` | [Consolidate Easing Tokens](./005-consolidate-easing-tokens.md) | MEDIUM | Cohesion & tokens | DONE |
| `006` | [Gate Card Hover Transforms Behind Pointer-Fine](./006-gate-touch-hover-transforms.md) | MEDIUM | Physicality & accessibility | DONE |
| `007` | [Remove Transitioned Blur Filters on Native Dialogs](./007-remove-dialog-blur-transitions.md) | LOW | Performance | DONE |

## Recommended Execution Order

1. **`005` (Consolidate Easing Tokens)** — establishes `--ease-out`, `--ease-in-out`, and `--ease-drawer` in `src/app/globals.css` so all subsequent plans reference shared tokens cleanly.
2. **`001` (Calm FloatingQuickActions)** — removes the highest-frequency distraction and GPU layer waste across every public route.
3. **`002` (Tighten UI Durations)** & **`003` (Drawer Curve & Duration)** — brings tabs, accordions, entrances, and the mobile sheet into crisp `< 300ms` / `420ms` budgets.
4. **`004` (Targeted Reduced Motion)** — preserves helpful `opacity`/`color` feedback while removing spatial motion.
5. **`006` (Gate Touch Hover Transforms)** & **`007` (Remove Dialog Blur Transitions)** — touch polish and Safari compositor optimization.
