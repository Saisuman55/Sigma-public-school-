import { describe, expect, it } from "vitest";
import { buildSafeCsv, escapeCsvCell } from "@/lib/csv";

describe("CSV formula-injection escaping", () => {
  it("neutralizes =, +, -, @, tab, and leading-space formulas", () => {
    expect(escapeCsvCell("=CMD()")).toBe(`"'=CMD()"`);
    expect(escapeCsvCell("  +1+1")).toBe(`"'  +1+1"`);
    expect(escapeCsvCell("-2+3")).toBe(`"'-2+3"`);
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
    expect(escapeCsvCell("\t=1")).toBe(`"'\t=1"`);
  });

  it("escapes embedded double quotes properly", () => {
    expect(escapeCsvCell('Parent "Quote" Name')).toBe(
      `"Parent ""Quote"" Name"`
    );
  });

  it("builds valid multi-row CSV output", () => {
    const csv = buildSafeCsv(["Name", "Note"], [["Aarav", "=HYPERLINK()"]]);
    expect(csv).toBe(`"Name","Note"\n"Aarav","'=HYPERLINK()"`);
  });
});
