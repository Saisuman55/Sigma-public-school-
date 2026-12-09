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
      className={`no-print print:hidden fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.75rem))] right-2 sm:right-3 z-30 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#dcdde3] bg-[#ffffff]/90 backdrop-blur-md text-[#2a2137] shadow-md transition-[opacity,transform,background-color,border-color,color] duration-200 hover:border-[#f29a1f] hover:bg-[#2a2137] hover:text-[#f8c677] active:scale-95 cursor-pointer ${
        visible
          ? "opacity-100 translate-y-0"
          : "pointer-events-none opacity-0 translate-y-3"
      }`}
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
