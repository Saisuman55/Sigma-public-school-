import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface PageBannerProps {
  title: string;
  subtitle: string;
  breadcrumb?: string;
  children?: React.ReactNode;
}

export function PageBanner({
  title,
  subtitle,
  breadcrumb,
  children,
}: PageBannerProps) {
  return (
    <section className="relative overflow-hidden border-b border-[#102B52]/10 bg-[#102B52] py-12 text-white sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl animate-fade-up">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Link
                href="/"
                className="transition-colors duration-150 hover:text-[#D9A441]"
              >
                Home
              </Link>
              <ChevronRight
                className="h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <span className="text-[#F4D08A]">{breadcrumb || title}</span>
            </nav>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {title}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              {subtitle}
            </p>
          </div>

          {children && (
            <div className="w-full min-w-0 max-w-full sm:w-auto sm:shrink-0">
              {children}
            </div>
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#D9A441] via-[#D9A441]/50 to-transparent"
      />
    </section>
  );
}
