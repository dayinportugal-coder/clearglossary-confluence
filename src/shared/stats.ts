import type { CategoryBreakdownItem, GlossaryHealthStats, GlossaryTerm } from "./types";

const ACRONYM_RE = /^[A-Z0-9]{2,8}(?:\s?[0-9]{1,2})?$/;

export function isAcronymTerm(term: GlossaryTerm): boolean {
  if (ACRONYM_RE.test(term.term.trim())) {
    return true;
  }
  return term.aliases.some((alias) => ACRONYM_RE.test(alias.trim()));
}

export function computeGlossaryStats(terms: GlossaryTerm[]): GlossaryHealthStats {
  const totalTerms = terms.length;
  const verifiedCount = terms.filter((t) => t.status === "verified").length;
  const draftCount = totalTerms - verifiedCount;
  const verifiedPercentage =
    totalTerms === 0 ? 0 : Math.round((verifiedCount / totalTerms) * 100);
  const acronymsCount = terms.filter(isAcronymTerm).length;

  const categoryCounts = new Map<string, number>();
  for (const item of terms) {
    const cat = item.category || "General";
    categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
  }

  const categoriesBreakdown: CategoryBreakdownItem[] = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage: totalTerms === 0 ? 0 : Math.round((count / totalTerms) * 100),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.category.localeCompare(b.category);
    });

  const unverifiedDrafts = terms
    .filter((t) => t.status === "draft")
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));

  return {
    totalTerms,
    verifiedCount,
    draftCount,
    verifiedPercentage,
    acronymsCount,
    categoriesBreakdown,
    unverifiedDrafts,
  };
}
