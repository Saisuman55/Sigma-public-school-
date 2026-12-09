"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  className,
}: DialogProps) {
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
      const r = dialog.getBoundingClientRect();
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
      aria-labelledby="ui-dialog-title"
      className={cn(
        "m-auto max-h-[90dvh] w-[min(92vw,56rem)] rounded-2xl border border-[#D8D0BE] bg-[#FDF9EE] p-0 shadow-2xl",
        className
      )}
    >
      <div className="flex max-h-[90dvh] flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#D8D0BE] px-4 py-3.5 sm:px-5">
          <div>
            <h2
              id="ui-dialog-title"
              className="font-heading text-base font-bold text-[#2a2137]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5e606b]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close dialog"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-[#D8D0BE] text-[#2a2137] transition-[background-color,transform] duration-100 ease-out hover:bg-[#E8F1FA] active:scale-95 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
