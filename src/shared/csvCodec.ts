import { checkTermConflicts, normalizeAliases, normalizeWhitespace } from "./glossaryEngine";
import type {
  CsvImportResult,
  CsvImportRow,
  CsvRowIssue,
  GlossaryTerm,
  TermStatus,
} from "./types";

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export const CSV_HEADERS = [
  "Term",
  "Aliases",
  "Category",
  "Status",
  "Definition",
  "Owner",
  "UpdatedAt",
] as const;

export function sanitizeCsvFormula(value: string): string {
  if (!value) return "";
  if (FORMULA_PREFIX_RE.test(value)) {
    return `'${value}`;
  }
  return value;
}

export function stripFormulaPrefix(value: string): string {
  if (value.startsWith("'") && value.length > 1 && FORMULA_PREFIX_RE.test(value.slice(1))) {
    return value.slice(1);
  }
  return value;
}

export function escapeCsvField(raw: string): string {
  const safe = sanitizeCsvFormula(raw ?? "");
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportTermsToCsv(terms: GlossaryTerm[]): string {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const item of terms) {
    const row = [
      item.term,
      item.aliases.join("; "),
      item.category,
      item.status,
      item.definition,
      item.owner,
      item.updatedAt,
    ].map(escapeCsvField);
    lines.push(row.join(","));
  }

  return lines.join("\r\n") + "\r\n";
}

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped quotes (""), and multi-line quoted values.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  if (!csvText || !csvText.trim()) return rows;

  const text = csvText.replace(/^\uFEFF/, "");
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r") {
      if (i + 1 < text.length && text[i + 1] === "\n") {
        i += 1;
      }
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField);
  if (currentRow.some((cell) => cell.trim().length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

export function importTermsFromCsv(
  csvText: string,
  existingTerms: GlossaryTerm[]
): CsvImportResult {
  const matrix = parseCsvMatrix(csvText);
  const validRows: CsvImportRow[] = [];
  const errors: CsvRowIssue[] = [];
  const warnings: CsvRowIssue[] = [];

  if (matrix.length === 0) {
    return { validRows, errors, warnings, skippedCount: 0 };
  }

  const headerRow = matrix[0].map((h) => normalizeWhitespace(h).toLowerCase());
  const hasHeader =
    headerRow.includes("term") && headerRow.includes("definition");

  const colIndex = (names: string[], fallback: number): number => {
    if (!hasHeader) return fallback;
    for (const name of names) {
      const idx = headerRow.indexOf(name);
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const termCol = colIndex(["term", "name", "acronym"], 0);
  const aliasesCol = colIndex(["aliases", "alias", "synonyms"], 1);
  const categoryCol = colIndex(["category", "domain", "team"], 2);
  const statusCol = colIndex(["status"], 3);
  const definitionCol = colIndex(["definition", "description", "meaning"], 4);
  const ownerCol = colIndex(["owner", "maintainer", "author"], 5);

  const startRow = hasHeader ? 1 : 0;
  const virtualExisting: GlossaryTerm[] = [...existingTerms];

  for (let i = startRow; i < matrix.length; i += 1) {
    const rowNumber = i + 1;
    const cells = matrix[i];
    const getCell = (idx: number): string =>
      idx >= 0 && idx < cells.length ? normalizeWhitespace(stripFormulaPrefix(cells[idx])) : "";

    const rawTerm = getCell(termCol);
    const rawDefinition = getCell(definitionCol);
    const rawAliases = getCell(aliasesCol);
    const rawCategory = getCell(categoryCol) || "General";
    const rawStatus = getCell(statusCol).toLowerCase();
    const rawOwner = getCell(ownerCol) || "Imported";

    if (!rawTerm) {
      errors.push({
        rowNumber,
        term: "(empty)",
        message: "Missing required Term value.",
      });
      continue;
    }

    if (!rawDefinition) {
      errors.push({
        rowNumber,
        term: rawTerm,
        message: "Missing required Definition value.",
      });
      continue;
    }

    if (FORMULA_PREFIX_RE.test(rawTerm) || FORMULA_PREFIX_RE.test(rawDefinition)) {
      warnings.push({
        rowNumber,
        term: rawTerm,
        message: "Leading formula character detected and neutralized for CSV safety.",
      });
    }

    const safeTerm = rawTerm.replace(FORMULA_PREFIX_RE, "");
    const safeDefinition = rawDefinition.replace(FORMULA_PREFIX_RE, "");
    const aliases = normalizeAliases(
      rawAliases ? rawAliases.split(/[;|]/).map((a) => a.trim()) : [],
      safeTerm
    );

    const status: TermStatus = rawStatus === "verified" ? "verified" : "draft";

    const conflict = checkTermConflicts(virtualExisting, {
      term: safeTerm,
      aliases,
    });

    if (conflict.hasConflict) {
      const first = conflict.conflicts[0];
      warnings.push({
        rowNumber,
        term: safeTerm,
        message: `Skipped duplicate: "${first.value}" already exists on "${first.conflictingTermName}".`,
      });
      continue;
    }

    validRows.push({
      rowNumber,
      input: {
        term: safeTerm,
        aliases,
        definition: safeDefinition,
        category: rawCategory,
        status,
        owner: rawOwner,
      },
    });

    virtualExisting.push({
      id: `import-row-${rowNumber}`,
      term: safeTerm,
      aliases,
      definition: safeDefinition,
      category: rawCategory,
      status,
      owner: rawOwner,
      createdAt: "",
      updatedAt: "",
    });
  }

  return {
    validRows,
    errors,
    warnings,
    skippedCount: errors.length + warnings.filter((w) => w.message.startsWith("Skipped")).length,
  };
}
