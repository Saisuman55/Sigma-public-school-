"use client";

import * as React from "react";
import { X } from "lucide-react";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  headerLeft?: React.ReactNode;
  children: React.ReactNode;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  headerLeft,
  children,
}: SheetProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const onClose = () => onOpenChange(false);
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const panel = dialog.querySelector("[data-sheet-panel]");
      if (!panel) return false;
      const r = panel.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        onOpenChange(false);
      }
      pressedOutside = false;
    };

    dialog.addEventListener("close", onClose);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);

    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [onOpenChange]);

  return (
    <dialog
      ref={ref}
      data-sheet-dialog
      aria-label={title}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-xs bg-transparent p-0"
    >
      <div
        data-sheet-panel
        className="flex h-full w-full flex-col border-l border-[#B3AA96] bg-[#E4DDD0]/95 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#B3AA96] px-4 py-3.5">
          {headerLeft || (
            <span className="font-heading text-sm font-bold text-[#102B52]">
              {title}
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close navigation menu"
            className="sps-btn-icon inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#B3AA96] text-[#102B52] transition-[background-color,transform] duration-150 hover:bg-[#D4CCB9] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </dialog>
  );
}
