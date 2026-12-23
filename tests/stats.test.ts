import { describe, expect, it } from "vitest";
import { computeGlossaryStats, isAcronymTerm } from "../src/shared/stats";
import type { GlossaryTerm } from "../src/shared/types";

const terms: GlossaryTerm[] = [
  {
    id: "1",
    term: "SLA",
    aliases: ["Service Level Agreement"],
    definition: "Uptime commitment.",
    category: "Operations",
    status: "verified",
    owner: "SRE",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
  {
    id: "2",
    term: "Feature Flag",
    aliases: ["FF"],
    definition: "Runtime toggle for gradual rollouts.",
    category: "Engineering",
    status: "verified",
    owner: "Platform",
    createdAt: "2026-10-02T00:00:00.000Z",
    updatedAt: "2026-10-02T00:00:00.000Z",
  },
  {
    id: "3",
    term: "Runbook",
    aliases: [],
    definition: "Step-by-step operational recovery guide.",
    category: "Operations",
    status: "draft",
    owner: "SRE",
    createdAt: "2026-10-03T00:00:00.000Z",
    updatedAt: "2026-10-05T00:00:00.000Z",
  },
  {
    id: "4",
    term: "Canary Release",
    aliases: [],
    definition: "Small percentage production rollout.",
    category: "Engineering",
    status: "draft",
    owner: "Release Eng",
    createdAt: "2026-10-04T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
  },
];

describe("stats", () => {
  it("computes total, verified %, acronyms, categories breakdown, and oldest-first drafts", () => {
    const stats = computeGlossaryStats(terms);

    expect(stats.totalTerms).toBe(4);
    expect(stats.verifiedCount).toBe(2);
    expect(stats.draftCount).toBe(2);
    expect(stats.verifiedPercentage).toBe(50);
    expect(stats.acronymsCount).toBe(2); // SLA + Feature Flag (alias FF)
    expect(isAcronymTerm(terms[2])).toBe(false);

    expect(stats.categoriesBreakdown).toEqual([
      { category: "Engineering", count: 2, percentage: 50 },
      { category: "Operations", count: 2, percentage: 50 },
    ]);

    expect(stats.unverifiedDrafts.map((t) => t.term)).toEqual([
      "Canary Release",
      "Runbook",
    ]);
  });

  it("handles empty glossary cleanly without NaN", () => {
    const stats = computeGlossaryStats([]);
    expect(stats.totalTerms).toBe(0);
    expect(stats.verifiedPercentage).toBe(0);
    expect(stats.categoriesBreakdown).toEqual([]);
    expect(stats.unverifiedDrafts).toEqual([]);
  });
});
