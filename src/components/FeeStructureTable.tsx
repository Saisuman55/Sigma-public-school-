export interface FeeStructureRow {
  standard: string;
  annualPackage: string;
  annualRebate: string;
  halfYearly: string;
  quarterly: string;
}

export const FEE_STRUCTURE_2027_28: FeeStructureRow[] = [
  { standard: "NURSERY", annualPackage: "₹25,000/-", annualRebate: "₹23,750/-", halfYearly: "₹12,500/-", quarterly: "₹6,250/-" },
  { standard: "L.K.G", annualPackage: "₹25,000/-", annualRebate: "₹23,750/-", halfYearly: "₹12,500/-", quarterly: "₹6,250/-" },
  { standard: "U.K.G", annualPackage: "₹26,500/-", annualRebate: "₹25,175/-", halfYearly: "₹13,250/-", quarterly: "₹6,625/-" },
  { standard: "Class I", annualPackage: "₹31,500/-", annualRebate: "₹29,925/-", halfYearly: "₹15,750/-", quarterly: "₹7,875/-" },
  { standard: "Class II", annualPackage: "₹32,700/-", annualRebate: "₹31,065/-", halfYearly: "₹16,350/-", quarterly: "₹8,175/-" },
  { standard: "Class III", annualPackage: "₹33,900/-", annualRebate: "₹32,205/-", halfYearly: "₹16,950/-", quarterly: "₹8,475/-" },
  { standard: "Class IV", annualPackage: "₹35,100/-", annualRebate: "₹33,345/-", halfYearly: "₹17,550/-", quarterly: "₹8,775/-" },
  { standard: "Class V", annualPackage: "₹36,500/-", annualRebate: "₹34,675/-", halfYearly: "₹18,250/-", quarterly: "₹9,125/-" },
  { standard: "Class VI", annualPackage: "₹36,500/-", annualRebate: "₹34,675/-", halfYearly: "₹18,250/-", quarterly: "₹9,125/-" },
  { standard: "Class VII", annualPackage: "₹40,200/-", annualRebate: "₹38,190/-", halfYearly: "₹20,100/-", quarterly: "₹10,050/-" },
  { standard: "Class VIII", annualPackage: "₹48,400/-", annualRebate: "₹46,000/-", halfYearly: "₹24,200/-", quarterly: "₹12,100/-" },
  { standard: "Class IX", annualPackage: "₹55,500/-", annualRebate: "₹52,725/-", halfYearly: "₹27,750/-", quarterly: "₹13,875/-" },
];

export function FeeStructureTable({ id = "fee-structure" }: { id?: string }) {
  return (
    <section
      id={id}
      className="scroll-mt-32 rounded-2xl border-2 border-[#102B52] bg-[#FAF8F4] overflow-hidden shadow-sm"
    >
      <div className="bg-[#102B52] px-5 py-4 text-white border-b-2 border-[#D9A441] flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#E8C57B]">
            Sigma Public School • Khordha, Odisha
          </p>
          <h3 className="font-heading text-lg sm:text-xl font-bold">
            Fee Structure — Academic Year 2027–28
          </h3>
        </div>
        <span className="rounded-full border border-[#D9A441]/60 bg-white/10 px-3 py-1 text-xs font-semibold text-[#F6D58E]">
          5% Rebate on One-Time Annual Payment
        </span>
      </div>

      {/* Mobile Card View (< sm): Zero horizontal scroll */}
      <div className="grid gap-2.5 p-3 sm:hidden">
        {FEE_STRUCTURE_2027_28.map((row, idx) => (
          <div
            key={row.standard}
            className={`rounded-xl border border-[#B3AA96] p-3.5 ${
              idx % 2 === 0 ? "bg-[#FAF8F4]" : "bg-[#EFECE4]"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#DBD5C9] pb-2">
              <span className="font-heading text-sm font-bold text-[#102B52]">
                {row.standard}
              </span>
              <span className="text-xs font-bold text-[#1D4F91]">
                5% Rebate: {row.annualRebate}
              </span>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
              <div>
                <dt className="text-[#4A586E]">Annual</dt>
                <dd className="font-bold text-[#102B52]">{row.annualPackage}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Half-Yearly</dt>
                <dd className="font-semibold text-[#1E2A3A]">{row.halfYearly}</dd>
              </div>
              <div>
                <dt className="text-[#4A586E]">Quarterly</dt>
                <dd className="font-semibold text-[#1E2A3A]">{row.quarterly}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* Desktop & Tablet Table (sm+) */}
      <div className="hidden sm:block overflow-x-auto p-5" tabIndex={0}>
        <table className="w-full min-w-[640px] border-collapse overflow-hidden rounded-xl border border-[#B3AA96] text-left text-xs sm:text-sm tabular-nums">
          <thead>
            <tr className="bg-[#102B52] text-white">
              <th className="px-4 py-3 font-bold">Standard</th>
              <th className="px-4 py-3 font-bold">
                Annual Package (Admission + Tuition Fees)
              </th>
              <th className="px-4 py-3 font-bold text-[#F6D58E]">
                Annual Package (5% Rebate)
              </th>
              <th className="px-4 py-3 font-bold">Half-Yearly</th>
              <th className="px-4 py-3 font-bold">Quarterly</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B3AA96]">
            {FEE_STRUCTURE_2027_28.map((row, idx) => (
              <tr
                key={row.standard}
                className={idx % 2 === 0 ? "bg-[#FAF8F4]" : "bg-[#EFECE4]"}
              >
                <td className="px-4 py-2.5 font-bold text-[#102B52]">
                  {row.standard}
                </td>
                <td className="px-4 py-2.5 font-semibold text-[#1E2A3A]">
                  {row.annualPackage}
                </td>
                <td className="px-4 py-2.5 font-bold text-[#1D4F91]">
                  {row.annualRebate}
                </td>
                <td className="px-4 py-2.5 font-medium text-[#1E2A3A]">
                  {row.halfYearly}
                </td>
                <td className="px-4 py-2.5 font-medium text-[#1E2A3A]">
                  {row.quarterly}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-[#DBD5C9] bg-[#EFECE4] px-5 py-3 text-xs text-[#2B384A]">
        <strong>Note:</strong> The ₹100 online Admission Form Fee is separate from the academic fee package above. For Class X fee schedule or applicable exemptions, please contact the School Office, Khordha.
      </div>
    </section>
  );
}
