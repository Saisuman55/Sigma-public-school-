"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

export function ScrollToTopButton() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll to top"
      className={`group no-print print:hidden fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))] right-[max(0.5rem,env(safe-area-inset-right))] sm:right-[max(0.75rem,env(safe-area-inset-right))] z-30 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#B3AA96] bg-[#FAF8F4]/90 backdrop-blur-md text-[#102B52] shadow-md transition-[opacity,transform,background-color,border-color,color] duration-200 ease-[var(--ease-out)] hover:border-[#D9A441] hover:bg-[#102B52] hover:text-[#F6D58E] active:scale-95 motion-reduce:active:scale-100 cursor-pointer ${
        visible
          ? "opacity-100 translate-y-0"
          : "pointer-events-none opacity-0 translate-y-3 motion-reduce:translate-y-0"
      }`}
    >
      <ArrowUp
        className="h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)] motion-safe:group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
    </button>
  );
}
