import { describe, expect, it } from "vitest";
import { extractPlainTextFromAdf, scanTextForTerms } from "../src/shared/termScanner";
import type { GlossaryTerm } from "../src/shared/types";

const terms: GlossaryTerm[] = [
  {
    id: "term-api",
    term: "API",
    aliases: ["REST API"],
    definition: "Application Programming Interface.",
    category: "Engineering",
    status: "verified",
    owner: "Platform",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
  {
    id: "term-sla",
    term: "SLA",
    aliases: ["Service Level Agreement"],
    definition: "Contractual uptime and response target.",
    category: "Operations",
    status: "verified",
    owner: "SRE",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
  {
    id: "term-soc2",
    term: "SOC 2",
    aliases: [],
    definition: "Security compliance standard.",
    category: "Security",
    status: "verified",
    owner: "Security",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
];

describe("termScanner", () => {
  it("matches whole-word terms and avoids false substring matches like rapid/capital", () => {
    const text = "Rapid capital growth is unrelated, while our REST API and (API) endpoints are covered.";
    const matches = scanTextForTerms(text, terms);

    expect(matches).toHaveLength(1);
    expect(matches[0].term.term).toBe("API");
    expect(matches[0].occurrences).toBe(2);
    expect(matches[0].matchedText).toBe("API");
  });

  it("does not match when only substring words appear", () => {
    const text = "Rapid expansion in the capital city requires careful planning and island logistics.";
    const matches = scanTextForTerms(text, terms);
    expect(matches).toHaveLength(0);
  });

  it("sorts detected terms by first appearance and matches aliases + multi-word terms", () => {
    const text =
      "Every enterprise deal requires SOC 2 compliance, a signed Service Level Agreement, and public API docs. Our SLA is 99.95%.";
    const matches = scanTextForTerms(text, terms);

    expect(matches.map((m) => m.term.term)).toEqual(["SOC 2", "SLA", "API"]);
    expect(matches[1].matchedViaAlias).toBe(true);
    expect(matches[1].occurrences).toBe(2);
  });

  it("extracts readable text from Confluence ADF JSON and storage HTML", () => {
    const adf = JSON.stringify({
      type: "doc",
      version: 1,
      content: [
        {
          type: "heading",
          content: [{ type: "text", text: "Platform Onboarding" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Review our " },
            { type: "text", text: "SOC 2" },
            { type: "text", text: " controls and API guidelines." },
          ],
        },
      ],
    });

    const plainFromAdf = extractPlainTextFromAdf(adf);
    expect(plainFromAdf).toContain("Platform Onboarding");
    expect(scanTextForTerms(plainFromAdf, terms).map((m) => m.term.term)).toEqual(["SOC 2", "API"]);

    const plainFromHtml = extractPlainTextFromAdf("<p>Our <strong>SLA</strong> &amp; API policy</p>");
    expect(plainFromHtml).toBe("Our SLA & API policy");
    expect(scanTextForTerms(plainFromHtml, terms).map((m) => m.term.term)).toEqual(["SLA", "API"]);
  });
});
