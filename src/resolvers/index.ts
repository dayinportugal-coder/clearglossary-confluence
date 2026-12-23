import Resolver from "@forge/resolver";
import api, { route, storage } from "@forge/api";
import {
  deleteTerm,
  filterAndSearchTerms,
  upsertTerm,
} from "../shared/glossaryEngine";
import { extractPlainTextFromAdf, scanTextForTerms } from "../shared/termScanner";
import { exportTermsToCsv, importTermsFromCsv } from "../shared/csvCodec";
import { computeGlossaryStats } from "../shared/stats";
import type {
  GlossaryFilter,
  GlossaryTerm,
  UpsertTermInput,
} from "../shared/types";

const resolver = new Resolver();

function storageKeyForSpace(spaceKey: string): string {
  const safeKey = (spaceKey || "global").replace(/[^a-zA-Z0-9_-]/g, "_");
  return `clearglossary:terms:${safeKey}`;
}

async function loadSpaceTerms(spaceKey: string): Promise<GlossaryTerm[]> {
  const stored = (await storage.get(storageKeyForSpace(spaceKey))) as
    | GlossaryTerm[]
    | undefined;
  return Array.isArray(stored) ? stored : [];
}

async function saveSpaceTerms(
  spaceKey: string,
  terms: GlossaryTerm[]
): Promise<void> {
  await storage.set(storageKeyForSpace(spaceKey), terms);
}

interface ResolverContext {
  extension?: {
    space?: { key?: string; id?: string };
    content?: { id?: string };
  };
}

function resolveSpaceKey(payload: Record<string, unknown>, context: ResolverContext): string {
  if (typeof payload.spaceKey === "string" && payload.spaceKey.trim()) {
    return payload.spaceKey.trim();
  }
  return context.extension?.space?.key ?? context.extension?.space?.id ?? "default";
}

resolver.define("getSpaceGlossary", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string; filter?: GlossaryFilter };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const terms = await loadSpaceTerms(spaceKey);
  const filtered = data.filter ? filterAndSearchTerms(terms, data.filter) : terms;
  const stats = computeGlossaryStats(terms);
  return { ok: true, spaceKey, terms: filtered, totalCount: terms.length, stats };
});

resolver.define("upsertGlossaryTerm", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string; input: UpsertTermInput };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const existing = await loadSpaceTerms(spaceKey);
  const result = upsertTerm(existing, data.input);
  if (!result.ok) {
    return { ok: false, error: result.error, conflicts: result.conflicts };
  }
  await saveSpaceTerms(spaceKey, result.terms);
  return {
    ok: true,
    term: result.term,
    terms: result.terms,
    stats: computeGlossaryStats(result.terms),
  };
});

resolver.define("deleteGlossaryTerm", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string; id: string };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const existing = await loadSpaceTerms(spaceKey);
  const next = deleteTerm(existing, data.id);
  await saveSpaceTerms(spaceKey, next);
  return {
    ok: true,
    terms: next,
    stats: computeGlossaryStats(next),
  };
});

resolver.define("importGlossaryCsv", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string; csvText: string };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const existing = await loadSpaceTerms(spaceKey);
  const parsed = importTermsFromCsv(data.csvText ?? "", existing);

  let updated = existing;
  for (const row of parsed.validRows) {
    const res = upsertTerm(updated, row.input);
    if (res.ok) {
      updated = res.terms;
    }
  }

  if (parsed.validRows.length > 0) {
    await saveSpaceTerms(spaceKey, updated);
  }

  return {
    ok: true,
    importedCount: parsed.validRows.length,
    errors: parsed.errors,
    warnings: parsed.warnings,
    terms: updated,
    stats: computeGlossaryStats(updated),
  };
});

resolver.define("exportGlossaryCsv", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const terms = await loadSpaceTerms(spaceKey);
  return {
    ok: true,
    csv: exportTermsToCsv(terms),
    count: terms.length,
  };
});

resolver.define("scanCurrentPage", async ({ payload, context }) => {
  const ctx = context as ResolverContext;
  const data = (payload ?? {}) as { spaceKey?: string; pageId?: string };
  const pageId = data.pageId ?? ctx.extension?.content?.id;
  const spaceKey = resolveSpaceKey(data, ctx);

  if (!pageId) {
    return { ok: false, error: "No Confluence page context available.", matches: [] };
  }

  const response = await api
    .asUser()
    .requestConfluence(
      route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`,
      {
        headers: { Accept: "application/json" },
      }
    );

  if (!response.ok) {
    return {
      ok: false,
      error: `Could not read page content (HTTP ${response.status}).`,
      matches: [],
    };
  }

  const pageJson = (await response.json()) as {
    id?: string;
    title?: string;
    body?: { atlas_doc_format?: { value?: string } };
  };

  const adfValue = pageJson.body?.atlas_doc_format?.value ?? "";
  const plainText = extractPlainTextFromAdf(adfValue);
  const terms = await loadSpaceTerms(spaceKey);
  const matches = scanTextForTerms(plainText, terms);

  return {
    ok: true,
    pageId,
    pageTitle: pageJson.title ?? "Untitled Page",
    matches,
    totalGlossaryTerms: terms.length,
  };
});

resolver.define("getTermForMacro", async ({ payload, context }) => {
  const data = (payload ?? {}) as { spaceKey?: string; termQuery?: string };
  const spaceKey = resolveSpaceKey(data, context as ResolverContext);
  const terms = await loadSpaceTerms(spaceKey);
  const query = (data.termQuery ?? "").trim().toLowerCase();

  if (!query) {
    return { ok: true, term: null, availableTerms: terms.map((t) => t.term) };
  }

  const found =
    terms.find((t) => t.id === data.termQuery) ??
    terms.find((t) => t.term.toLowerCase() === query) ??
    terms.find((t) => t.aliases.some((a) => a.toLowerCase() === query)) ??
    null;

  return { ok: true, term: found, availableTerms: terms.map((t) => t.term) };
});

export const handler = resolver.getDefinitions();
