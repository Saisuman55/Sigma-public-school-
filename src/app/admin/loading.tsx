export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading admin view">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-[#C2B8A3]" />
          <div className="h-4 w-48 rounded-md bg-[#C2B8A3]/70" />
        </div>
        <div className="h-11 w-40 rounded-xl bg-[#C2B8A3]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-[#B3AA96] bg-[#FAF8F4]/80 p-5"
          >
            <div className="h-3 w-24 rounded bg-[#D5CDBE]" />
            <div className="mt-4 h-8 w-16 rounded bg-[#C2B8A3]" />
          </div>
        ))}
      </div>

      <div className="h-64 rounded-xl border border-[#B3AA96] bg-[#FAF8F4]/80 p-5" />
    </div>
  );
}
