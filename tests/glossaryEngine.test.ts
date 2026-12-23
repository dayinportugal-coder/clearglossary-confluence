import { describe, expect, it } from "vitest";
import {
  checkTermConflicts,
  deleteTerm,
  filterAndSearchTerms,
  getAvailableLetters,
  groupTermsAlphabetically,
  upsertTerm,
} from "../src/shared/glossaryEngine";
import type { GlossaryTerm } from "../src/shared/types";

const sampleTerms: GlossaryTerm[] = [
  {
    id: "term-api",
    term: "API",
    aliases: ["Application Programming Interface"],
    definition: "Contract that lets internal services and external clients exchange data.",
    category: "Engineering",
    status: "verified",
    owner: "Platform Team",
    createdAt: "2026-10-01T10:00:00.000Z",
    updatedAt: "2026-11-01T10:00:00.000Z",
  },
  {
    id: "term-arr",
    term: "ARR",
    aliases: ["Annual Recurring Revenue"],
    definition: "Normalized recurring subscription revenue across active annual contracts.",
    category: "Finance",
    status: "verified",
    owner: "Finance Ops",
    createdAt: "2026-10-02T10:00:00.000Z",
    updatedAt: "2026-11-05T10:00:00.000Z",
  },
  {
    id: "term-rbac",
    term: "RBAC",
    aliases: ["Role-Based Access Control"],
    definition: "Permission model granting access based on user roles rather than individuals.",
    category: "Security",
    status: "draft",
    owner: "Security Team",
    createdAt: "2026-10-03T10:00:00.000Z",
    updatedAt: "2026-10-15T10:00:00.000Z",
  },
  {
    id: "term-99th",
    term: "99th Percentile",
    aliases: ["P99"],
    definition: "Latency threshold below which 99% of requests complete.",
    category: "Engineering",
    status: "verified",
    owner: "SRE",
    createdAt: "2026-10-04T10:00:00.000Z",
    updatedAt: "2026-11-10T10:00:00.000Z",
  },
];

describe("glossaryEngine", () => {
  it("normalizes whitespace and deduplicates aliases when creating a term", () => {
    const res = upsertTerm(
      sampleTerms,
      {
        term: "  SOC   2  ",
        aliases: ["SOC 2", "  Service Organization Control 2 ", "service organization control 2"],
        definition: "  Independent security compliance audit framework. ",
        category: "Security",
        status: "verified",
        owner: "Compliance",
      },
      "2026-12-23T10:00:00.000Z"
    );

    expect(res.ok).toBe(true);
    expect(res.term?.term).toBe("SOC 2");
    expect(res.term?.aliases).toEqual(["Service Organization Control 2"]);
    expect(res.term?.definition).toBe("Independent security compliance audit framework.");
    expect(res.terms.length).toBe(5);
  });

  it("rejects empty term name or empty definition", () => {
    const noTerm = upsertTerm(sampleTerms, { term: "   ", definition: "Valid definition" });
    expect(noTerm.ok).toBe(false);
    expect(noTerm.error).toContain("Term name");

    const noDef = upsertTerm(sampleTerms, { term: "SLA", definition: "   " });
    expect(noDef.ok).toBe(false);
    expect(noDef.error).toContain("Definition");
  });

  it("detects case-insensitive duplicate primary term conflicts", () => {
    const check = checkTermConflicts(sampleTerms, { term: "api" });
    expect(check.hasConflict).toBe(true);
    expect(check.conflicts[0].conflictingTermName).toBe("API");
    expect(check.conflicts[0].matchedField).toBe("term");
  });

  it("detects case-insensitive alias conflicts across existing terms", () => {
    const res = upsertTerm(sampleTerms, {
      term: "Recurring Revenue",
      aliases: ["annual recurring revenue"],
      definition: "Duplicate revenue alias test.",
    });
    expect(res.ok).toBe(false);
    expect(res.conflicts?.[0].conflictingTermName).toBe("ARR");
    expect(res.conflicts?.[0].matchedField).toBe("alias");
  });

  it("allows editing an existing term without self-conflict", () => {
    const res = upsertTerm(
      sampleTerms,
      {
        id: "term-rbac",
        term: "RBAC",
        aliases: ["Role-Based Access Control", "Role Permissions"],
        definition: "Updated verified permission model.",
        category: "Security",
        status: "verified",
        owner: "Security Team",
      },
      "2026-12-23T11:00:00.000Z"
    );
    expect(res.ok).toBe(true);
    expect(res.term?.status).toBe("verified");
    expect(res.term?.aliases).toContain("Role Permissions");
  });

  it("filters by instant search across term, alias, definition, and category", () => {
    expect(filterAndSearchTerms(sampleTerms, { query: "recurring" }).map((t) => t.term)).toEqual(["ARR"]);
    expect(filterAndSearchTerms(sampleTerms, { query: "security" }).map((t) => t.term)).toEqual(["RBAC"]);
    expect(filterAndSearchTerms(sampleTerms, { query: "p99" }).map((t) => t.term)).toEqual(["99th Percentile"]);
  });

  it("filters by category, status, and starting letter", () => {
    expect(filterAndSearchTerms(sampleTerms, { category: "Engineering", status: "verified" })).toHaveLength(2);
    expect(filterAndSearchTerms(sampleTerms, { status: "draft" }).map((t) => t.term)).toEqual(["RBAC"]);
    expect(filterAndSearchTerms(sampleTerms, { letter: "A" }).map((t) => t.term)).toEqual(["API", "ARR"]);
    expect(filterAndSearchTerms(sampleTerms, { letter: "#" }).map((t) => t.term)).toEqual(["99th Percentile"]);
  });

  it("groups terms alphabetically with # last and deletes by id", () => {
    const groups = groupTermsAlphabetically(sampleTerms);
    expect(groups.map((g) => g.letter)).toEqual(["A", "R", "#"]);
    expect(getAvailableLetters(sampleTerms)).toEqual(["A", "R", "#"]);

    const afterDelete = deleteTerm(sampleTerms, "term-arr");
    expect(afterDelete.map((t) => t.id)).not.toContain("term-arr");
    expect(afterDelete).toHaveLength(3);
  });
});
