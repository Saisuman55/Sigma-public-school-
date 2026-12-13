# 001 — Calm FloatingQuickActions (Remove Concurrent Infinite Loops & Idle will-change)

- **Status**: TODO
- **Commit**: `378382d`
- **Severity**: HIGH
- **Category**: Purpose & frequency / Performance
- **Estimated scope**: 2 files (`src/components/FloatingQuickActions.tsx`, `src/app/globals.css`)

## Problem

On every public page, `FloatingQuickActions` runs 6 concurrent infinite animations (`animate-attention-bounce`, `animate-attention-bounce-delayed`, `animate-ping`, and `animate-gentle-blink`), with `animate-attention-bounce` translating buttons `-8px` horizontally every `3.4s` and promoting permanent `will-change: transform` GPU layers:

```tsx
/* src/components/FloatingQuickActions.tsx:54,62-63 — current */
className={`animate-attention-bounce relative overflow-visible inline-flex h-11 w-11 ...`}
<span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D9A441] opacity-70" />
<span className="animate-gentle-blink relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D9A441] ring-2 ring-[#FAF8F4]" />
```

```css
/* src/app/globals.css:283-291 — current */
.animate-attention-bounce {
  animation: sps-attention-bounce 3.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  will-change: transform;
}
```

Continuous horizontal jumping on a persistent floating utility distracts parents reading content and wastes compositor memory.

## Target

- Remove `animate-attention-bounce`, `animate-attention-bounce-delayed`, and `animate-ping` from both buttons.
- Keep a single calm static indicator dot (or subtle `animate-gentle-blink` only on the New Enquiry indicator dot, without `scale` or `will-change`).
- Keep crisp hover/press feedback (`160ms var(--ease-out)` and `active:scale-[0.97]`).

## Repo conventions to follow

- Shared easing tokens live in `src/app/globals.css` (`:root`).
- Exemplar: `src/components/ScrollToTopButton.tsx:39` uses `transition-[opacity,transform,background-color,border-color,color] duration-200 active:scale-95` with zero infinite bounce.

## Steps

1. In `src/components/FloatingQuickActions.tsx`:
   - Line 54: remove `animate-attention-bounce` and change `active:scale-95` to `active:scale-[0.97]` with `duration-150`.
   - Lines 62 & 90: remove the `<span className="motion-safe:animate-ping ...">` elements.
   - Line 84: remove `animate-attention-bounce-delayed` and change `active:scale-95` to `active:scale-[0.97]` with `duration-150`.
   - Line 91: remove `animate-gentle-blink` from the WhatsApp dot so only the primary New Enquiry dot has a subtle pulse (or static dot).
2. In `src/app/globals.css` (lines 212–291):
   - Update `@keyframes sps-gentle-blink` to animate `opacity` only (`1` → `0.55` → `1`, no `transform: scale()`).
   - Remove unused `@keyframes sps-attention-bounce`, `.animate-attention-bounce`, and `.animate-attention-bounce-delayed` (and `@keyframes sps-enroll-peek` / `.animate-enroll-peek` if unused anywhere in `src/`).

## Boundaries

- Do NOT modify tooltip visibility (`group-hover:visible`) or `aria-label` attributes.
- Do NOT change fixed positioning (`right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30`) or `print:hidden`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run lint && npm run typecheck && npm run build` exits `0`.
- **Feel check**:
  - Open `/` on desktop (`1440×900`) and mobile (`390×844`): the right-edge Enquiry and WhatsApp buttons sit calmly without jumping horizontally.
  - Press either button and confirm crisp `150ms` `scale(0.97)` feedback.
  - In DevTools Layers panel, confirm idle buttons do not retain permanent `will-change` layer promotion.
- **Done when**: Zero horizontal bouncing occurs on `FloatingQuickActions` and all checks pass.
