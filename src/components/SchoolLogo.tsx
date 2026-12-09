import { GraduationCap } from "lucide-react";

interface SchoolLogoProps {
  logoUrl?: string;
  schoolName: string;
  size?: "sm" | "md" | "lg";
}

export function SchoolLogo({
  logoUrl,
  schoolName,
  size = "md",
}: SchoolLogoProps) {
  const sizeClasses = {
    sm: "h-12 w-12",
    md: "h-16 w-16",
    lg: "h-16 w-16 sm:h-20 sm:w-20",
  }[size];

  if (logoUrl && logoUrl.trim().length > 0) {
    return (
      <div
        className={`${sizeClasses} shrink-0 flex items-center justify-center rounded-2xl bg-white border-2 border-[#f29a1f] ring-2 ring-[#f29a1f]/40 shadow-md overflow-hidden`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={`${schoolName} official logo`}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClasses} shrink-0 flex flex-col items-center justify-center rounded-xl bg-[#2a2137] text-[#f29a1f] border border-[#f29a1f]/40 shadow-xs`}
    >
      <GraduationCap className="h-5 w-5" />
      <span className="text-[9px] font-bold tracking-wider uppercase leading-none mt-0.5 text-white">
        1994
      </span>
    </div>
  );
}
