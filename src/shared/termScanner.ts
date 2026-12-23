import type { GlossaryTerm, ScannedTermMatch } from "./types";

interface AdfNode {
  type?: string;
  text?: string;
  content?: AdfNode[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function walkAdfNode(node: AdfNode | null | undefined, parts: string[]): void {
  if (!node || typeof node !== "object") return;
  if (typeof node.text === "string" && node.text.length > 0) {
    parts.push(node.text);
  }
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      walkAdfNode(child, parts);
    }
    if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "listItem" ||
      node.type === "tableCell" ||
      node.type === "tableHeader" ||
      node.type === "blockquote"
    ) {
      parts.push("\n");
    }
  }
}

export function extractPlainTextFromAdf(input: unknown): string {
  if (input == null) return "";

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed) as AdfNode;
        if (parsed && typeof parsed === "object" && (parsed.type || Array.isArray(parsed.content))) {
          const parts: string[] = [];
          walkAdfNode(parsed, parts);
          return parts.join(" ").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
        }
      } catch {
        // Fall through to HTML/plain text handling.
      }
    }

    // Strip Confluence storage XHTML/HTML tags cleanly while preserving word boundaries
    return trimmed
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (typeof input === "object") {
    const parts: string[] = [];
    walkAdfNode(input as AdfNode, parts);
    return parts.join(" ").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim();
  }

  return "";
}

/**
 * Builds a word-boundary aware RegExp for a glossary term or alias.
 * Uses negative lookbehind/lookahead on ASCII/Unicode word chars so "API" matches
 * "REST API", "(API)", "API's", and "API-first" without matching "rapid" or "capital".
 */
function buildBoundaryRegex(phrase: string): RegExp {
  const escaped = escapeRegExp(phrase.trim()).replace(/\s+/g, "\\s+");
  return new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, "gi");
}

export function scanTextForTerms(
  pageText: string,
  terms: GlossaryTerm[]
): ScannedTermMatch[] {
  if (!pageText || !pageText.trim() || terms.length === 0) {
    return [];
  }

  const results: ScannedTermMatch[] = [];

  for (const term of terms) {
    const candidates: { text: string; isAlias: boolean }[] = [
      { text: term.term, isAlias: false },
      ...term.aliases.map((alias) => ({ text: alias, isAlias: true })),
    ].filter((c) => c.text.trim().length > 0);

    // Track matched character spans for this term so overlapping alias/term spans aren't double-counted
    const matchedSpans: Array<{ start: number; end: number; matchedText: string; isAlias: boolean }> = [];

    for (const candidate of candidates) {
      const regex = buildBoundaryRegex(candidate.text);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(pageText)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        const overlaps = matchedSpans.some((s) => start < s.end && end > s.start);
        if (!overlaps) {
          matchedSpans.push({
            start,
            end,
            matchedText: match[0],
            isAlias: candidate.isAlias,
          });
        }
      }
    }

    if (matchedSpans.length > 0) {
      matchedSpans.sort((a, b) => a.start - b.start);
      const first = matchedSpans[0];
      results.push({
        term,
        matchedText: first.matchedText,
        firstIndex: first.start,
        occurrences: matchedSpans.length,
        matchedViaAlias: first.isAlias,
      });
    }
  }

  results.sort((a, b) => {
    if (a.firstIndex !== b.firstIndex) return a.firstIndex - b.firstIndex;
    return a.term.term.localeCompare(b.term.term, "en", { sensitivity: "base" });
  });

  return results;
}
