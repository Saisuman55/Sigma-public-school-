interface SchoolCrest3DProps {
  logoUrl: string;
  schoolName: string;
  establishedYear?: number;
}

export function SchoolCrest3D({
  logoUrl,
  schoolName,
  establishedYear = 1994,
}: SchoolCrest3DProps) {
  return (
    <div className="flex flex-col items-center justify-center py-2">
      {/* 3D Perspective Stage */}
      <div className="[perspective:1000px] relative flex size-40 max-w-full items-center justify-center sm:size-48">
        <div className="animate-rotate-3d motion-reduce:animate-none relative size-36 sm:size-44 [transform-style:preserve-3d]">
          {/* Front Face */}
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full border-4 border-[#D9A441] bg-white shadow-xl [backface-visibility:hidden] [transform:translateZ(6px)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl || "/school-assets/logo.jpg"}
              alt={`${schoolName} 3D official crest`}
              className="h-full w-full object-contain"
            />
          </div>

          {/* 3D Metallic Gold Rim Thickness Layers */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[5px] border-[#B8862D] bg-[#B8862D] [transform:translateZ(3px)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[5px] border-[#9A6E1B] bg-[#9A6E1B] [transform:translateZ(0px)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[5px] border-[#B8862D] bg-[#B8862D] [transform:translateZ(-3px)]"
          />

          {/* Back Face (Engraved Navy & Gold Medallion) */}
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-4 border-[#D9A441] bg-[#102B52] p-4 text-center text-white shadow-xl [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(6px)]">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#F4D08A]">
              Est. {establishedYear}
            </span>
            <span
              translate="no"
              className="mt-1.5 font-heading text-sm font-extrabold leading-tight text-white sm:text-base"
            >
              {schoolName}
            </span>
            <span className="mt-2 h-0.5 w-10 rounded-full bg-[#D9A441]" />
            <span className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[#F4D08A]">
              To Learn to Lead
            </span>
            <span className="mt-0.5 text-[10px] text-slate-300">
              Khordha, Odisha
            </span>
          </div>
        </div>
      </div>

      {/* Grounded 3D Shadow */}
      <div
        aria-hidden="true"
        className="mt-2 h-3 w-28 rounded-full bg-[#102B52]/20 blur-sm"
      />
    </div>
  );
}
