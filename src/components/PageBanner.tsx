import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface PageBannerProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  breadcrumb?: string;
  children?: React.ReactNode;
}

export function PageBanner({
  title,
  subtitle,
  eyebrow,
  breadcrumb,
  children,
}: PageBannerProps) {
  return (
    <section className="relative overflow-hidden border-b border-[#102B52]/10 bg-[#102B52] py-12 text-white sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(29,79,145,0.22)_0%,transparent_55%)]"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <nav
              aria-label="Breadcrumb"
              className="mb-3 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Link
                href="/"
                className="transition-colors hover:text-[#D9A441]"
              >
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-[#D9A441]">{breadcrumb || title}</span>
            </nav>

            {eyebrow && (
              <p className="text-xs font-semibold tracking-wide text-[#D9A441]">
                {eyebrow}
              </p>
            )}

            <h1 className="mt-1.5 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {title}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              {subtitle}
            </p>
          </div>

          {children && <div className="shrink-0">{children}</div>}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#D9A441] via-[#D9A441]/50 to-transparent"
      />
    </section>
  );
}
