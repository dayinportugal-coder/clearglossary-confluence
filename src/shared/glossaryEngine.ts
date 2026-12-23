import type {
  AlphabeticalGroup,
  ConflictCheckResult,
  ConflictDetail,
  GlossaryFilter,
  GlossaryTerm,
  TermStatus,
  UpsertResult,
  UpsertTermInput,
} from "./types";

export const DEFAULT_CATEGORY = "General";

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function normalizeKey(value: string): string {
  return normalizeWhitespace(value).toLowerCase();
}

export function normalizeAliases(
  aliases: string[] | undefined,
  primaryTerm: string
): string[] {
  if (!aliases || aliases.length === 0) return [];
  const primaryKey = normalizeKey(primaryTerm);
  const seen = new Set<string>([primaryKey]);
  const out: string[] = [];

  for (const raw of aliases) {
    const cleaned = normalizeWhitespace(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

export function generateTermId(term: string, existingIds: Set<string>): string {
  const baseSlug = normalizeWhitespace(term)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "term";

  let candidate = `term-${baseSlug}`;
  let suffix = 2;
  while (existingIds.has(candidate)) {
    candidate = `term-${baseSlug}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function checkTermConflicts(
  existing: GlossaryTerm[],
  candidate: { term: string; aliases?: string[] },
  excludeId?: string
): ConflictCheckResult {
  const normalizedTerm = normalizeWhitespace(candidate.term);
  const normalizedAliases = normalizeAliases(candidate.aliases, normalizedTerm);
  const candidateValues = [normalizedTerm, ...normalizedAliases].filter(Boolean);
  const candidateKeys = new Map<string, string>();
  for (const val of candidateValues) {
    candidateKeys.set(val.toLowerCase(), val);
  }

  const conflicts: ConflictDetail[] = [];

  for (const item of existing) {
    if (excludeId && item.id === excludeId) continue;

    const existingTermKey = normalizeKey(item.term);
    const matchedPrimary = candidateKeys.get(existingTermKey);
    if (matchedPrimary) {
      conflicts.push({
        value: matchedPrimary,
        conflictingTermId: item.id,
        conflictingTermName: item.term,
        matchedField: "term",
      });
    }

    for (const alias of item.aliases) {
      const aliasKey = normalizeKey(alias);
      const matchedAlias = candidateKeys.get(aliasKey);
      if (matchedAlias) {
        conflicts.push({
          value: matchedAlias,
          conflictingTermId: item.id,
          conflictingTermName: item.term,
          matchedField: "alias",
        });
      }
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

export function upsertTerm(
  terms: GlossaryTerm[],
  input: UpsertTermInput,
  nowIso: string = new Date().toISOString()
): UpsertResult {
  const term = normalizeWhitespace(input.term ?? "");
  const definition = normalizeWhitespace(input.definition ?? "");

  if (!term) {
    return { ok: false, terms, error: "Term name is required." };
  }
  if (!definition) {
    return { ok: false, terms, error: "Definition is required." };
  }

  const aliases = normalizeAliases(input.aliases, term);
  const category = normalizeWhitespace(input.category ?? "") || DEFAULT_CATEGORY;
  const status: TermStatus = input.status === "verified" ? "verified" : "draft";
  const owner = normalizeWhitespace(input.owner ?? "") || "Unassigned";

  const existingIndex = input.id ? terms.findIndex((t) => t.id === input.id) : -1;
  const excludeId = existingIndex >= 0 ? terms[existingIndex].id : undefined;

  const conflictCheck = checkTermConflicts(terms, { term, aliases }, excludeId);
  if (conflictCheck.hasConflict) {
    const first = conflictCheck.conflicts[0];
    const fieldLabel = first.matchedField === "term" ? "term" : "alias";
    return {
      ok: false,
      terms,
      conflicts: conflictCheck.conflicts,
      error: `"${first.value}" conflicts with existing ${fieldLabel} on "${first.conflictingTermName}".`,
    };
  }

  if (existingIndex >= 0) {
    const prev = terms[existingIndex];
    const updated: GlossaryTerm = {
      ...prev,
      term,
      aliases,
      definition,
      category,
      status,
      owner,
      updatedAt: nowIso,
    };
    const next = [...terms];
    next[existingIndex] = updated;
    return { ok: true, term: updated, terms: sortTermsAlphabetically(next) };
  }

  const existingIds = new Set(terms.map((t) => t.id));
  const created: GlossaryTerm = {
    id: input.id && !existingIds.has(input.id) ? input.id : generateTermId(term, existingIds),
    term,
    aliases,
    definition,
    category,
    status,
    owner,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    ok: true,
    term: created,
    terms: sortTermsAlphabetically([...terms, created]),
  };
}

export function deleteTerm(terms: GlossaryTerm[], id: string): GlossaryTerm[] {
  return terms.filter((t) => t.id !== id);
}

export function getTermLetter(term: string): string {
  const trimmed = normalizeWhitespace(term);
  if (!trimmed) return "#";
  const first = trimmed[0].toUpperCase();
  return /^[A-Z]$/.test(first) ? first : "#";
}

export function sortTermsAlphabetically(terms: GlossaryTerm[]): GlossaryTerm[] {
  return [...terms].sort((a, b) =>
    a.term.localeCompare(b.term, "en", { sensitivity: "base" })
  );
}

export function filterAndSearchTerms(
  terms: GlossaryTerm[],
  filter: GlossaryFilter
): GlossaryTerm[] {
  const query = normalizeKey(filter.query ?? "");
  const category = normalizeWhitespace(filter.category ?? "");
  const status = filter.status ?? "all";
  const letter = (filter.letter ?? "ALL").toUpperCase();

  const filtered = terms.filter((item) => {
    if (category && category.toLowerCase() !== "all") {
      if (item.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
    }

    if (status !== "all" && item.status !== status) {
      return false;
    }

    if (letter && letter !== "ALL") {
      if (getTermLetter(item.term) !== letter) {
        return false;
      }
    }

    if (query) {
      const haystack = [
        item.term,
        ...item.aliases,
        item.definition,
        item.category,
        item.owner,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  return sortTermsAlphabetically(filtered);
}

export function groupTermsAlphabetically(terms: GlossaryTerm[]): AlphabeticalGroup[] {
  const sorted = sortTermsAlphabetically(terms);
  const map = new Map<string, GlossaryTerm[]>();

  for (const item of sorted) {
    const letter = getTermLetter(item.term);
    const bucket = map.get(letter);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(letter, [item]);
    }
  }

  const letters = Array.from(map.keys()).sort((a, b) => {
    if (a === "#") return 1;
    if (b === "#") return -1;
    return a.localeCompare(b);
  });

  return letters.map((letter) => ({
    letter,
    terms: map.get(letter) ?? [],
  }));
}

export function getAvailableLetters(terms: GlossaryTerm[]): string[] {
  return groupTermsAlphabetically(terms).map((g) => g.letter);
}
