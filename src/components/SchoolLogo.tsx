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

  const hasLogo = Boolean(logoUrl && logoUrl.trim().length > 0);

  return (
    <div
      className={`${sizeClasses} shrink-0 [perspective:800px] flex items-center justify-center`}
    >
      <div className="relative h-full w-full [transform-style:preserve-3d] motion-safe:animate-rotate-3d group-hover:[animation-play-state:paused]">
        {/* Front Face */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full border-2 border-[#D9A441] bg-white shadow-md [backface-visibility:hidden] [transform:translateZ(3px)]">
          {hasLogo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoUrl}
              alt={`${schoolName} official logo`}
              className="h-full w-full object-contain"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full w-full flex-col items-center justify-center bg-[#102B52] text-[#D9A441]"
            >
              <GraduationCap className="h-5 w-5" />
              <span className="mt-0.5 text-[8px] font-bold uppercase leading-none tracking-wider text-white">
                1994
              </span>
            </div>
          )}
        </div>

        {/* 3D Metallic Gold Rim Thickness Layers */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] border-[#B8862D] bg-[#B8862D] [transform:translateZ(1px)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] border-[#9A6E1B] bg-[#9A6E1B] [transform:translateZ(-1px)]"
        />

        {/* Back Face (Engraved Navy & Gold Medallion) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-2 border-[#D9A441] bg-[#102B52] p-1 text-center text-white shadow-md [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(3px)]"
        >
          <span className="text-[8px] font-bold uppercase tracking-widest text-[#F4D08A] sm:text-[9px]">
            Est. 1994
          </span>
          <span className="mt-0.5 font-heading text-[9px] font-extrabold uppercase leading-tight tracking-tight text-white sm:text-[10px]">
            SPS
          </span>
          <span className="mt-0.5 h-0.5 w-5 rounded-full bg-[#D9A441]" />
          <span className="mt-0.5 text-[7px] font-semibold uppercase tracking-wider text-[#F4D08A] sm:text-[8px]">
            Khordha
          </span>
        </div>
      </div>
    </div>
  );
}
