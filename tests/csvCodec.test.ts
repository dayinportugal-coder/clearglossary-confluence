import { describe, expect, it } from "vitest";
import {
  exportTermsToCsv,
  importTermsFromCsv,
  parseCsvMatrix,
  sanitizeCsvFormula,
} from "../src/shared/csvCodec";
import type { GlossaryTerm } from "../src/shared/types";

const baseTerms: GlossaryTerm[] = [
  {
    id: "term-okr",
    term: "OKR",
    aliases: ["Objectives and Key Results"],
    definition: 'Quarterly goal framework: "stretch" objectives, measurable results.',
    category: "Product",
    status: "verified",
    owner: "Product Ops",
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
  },
];

describe("csvCodec", () => {
  it("exports RFC-4180 CSV with quoted commas and escaped quotes", () => {
    const csv = exportTermsToCsv(baseTerms);
    expect(csv).toContain("Term,Aliases,Category,Status,Definition,Owner,UpdatedAt");
    expect(csv).toContain('"Quarterly goal framework: ""stretch"" objectives, measurable results."');
  });

  it("sanitizes spreadsheet formula-injection characters on export", () => {
    expect(sanitizeCsvFormula("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvFormula("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvFormula("-1+1")).toBe("'-1+1");
    expect(sanitizeCsvFormula("@RISK")).toBe("'@RISK");
    expect(sanitizeCsvFormula("Normal text")).toBe("Normal text");
  });

  it("parses multi-line quoted CSV fields accurately", () => {
    const csv = 'Term,Aliases,Category,Status,Definition,Owner\r\n"RFC","Request for Comments",Engineering,verified,"Design proposal\nreviewed by peers",Staff Eng';
    const matrix = parseCsvMatrix(csv);
    expect(matrix).toHaveLength(2);
    expect(matrix[1][4]).toBe("Design proposal\nreviewed by peers");
  });

  it("validates missing fields, skips duplicates, and neutralizes formula prefixes on import", () => {
    const csv = [
      "Term,Aliases,Category,Status,Definition,Owner",
      "MTTR,Mean Time to Recovery,Operations,verified,Average time to restore a service after an incident.,SRE",
      "OKR,Goals,Product,verified,Duplicate of existing OKR.,Product",
      ",MissingName,General,draft,Has no term name.,Ops",
      "DPA,,Legal,draft,,Legal",
      "=HACK,,Security,draft,+evil formula definition,Sec",
    ].join("\n");

    const result = importTermsFromCsv(csv, baseTerms);
    expect(result.validRows).toHaveLength(2);
    expect(result.validRows[0].input.term).toBe("MTTR");
    expect(result.validRows[1].input.term).toBe("HACK");
    expect(result.validRows[1].input.definition).toBe("evil formula definition");
    expect(result.errors).toHaveLength(2);
    expect(result.warnings.some((w) => w.message.includes("Skipped duplicate"))).toBe(true);
    expect(result.warnings.some((w) => w.message.includes("formula character"))).toBe(true);
  });

  it("detects duplicates within the same imported CSV batch", () => {
    const csv = [
      "Term,Aliases,Category,Status,Definition,Owner",
      "SSO,Single Sign-On,Security,verified,Centralized login.,IT",
      "Single Sign-On,,Security,draft,Duplicate via alias in same CSV.,IT",
    ].join("\n");

    const result = importTermsFromCsv(csv, []);
    expect(result.validRows).toHaveLength(1);
    expect(result.warnings).toHaveLength(1);
    expect(result.skippedCount).toBe(1);
  });
});
