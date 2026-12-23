export type TermStatus = "verified" | "draft";

export type TermCategory =
  | "Engineering"
  | "Product"
  | "Operations"
  | "Finance"
  | "Security"
  | "Legal"
  | "People"
  | "General";

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases: string[];
  definition: string;
  category: TermCategory | string;
  status: TermStatus;
  owner: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertTermInput {
  id?: string;
  term: string;
  aliases?: string[];
  definition: string;
  category?: string;
  status?: TermStatus;
  owner?: string;
}

export interface GlossaryFilter {
  query?: string;
  category?: string;
  status?: TermStatus | "all";
  letter?: string; // "A"-"Z", "#", or "ALL"
}

export interface ConflictDetail {
  value: string;
  conflictingTermId: string;
  conflictingTermName: string;
  matchedField: "term" | "alias";
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflicts: ConflictDetail[];
}

export interface UpsertResult {
  ok: boolean;
  term?: GlossaryTerm;
  terms: GlossaryTerm[];
  error?: string;
  conflicts?: ConflictDetail[];
}

export interface AlphabeticalGroup {
  letter: string;
  terms: GlossaryTerm[];
}

export interface ScannedTermMatch {
  term: GlossaryTerm;
  matchedText: string;
  firstIndex: number;
  occurrences: number;
  matchedViaAlias: boolean;
}

export interface CsvImportRow {
  rowNumber: number;
  input: UpsertTermInput;
}

export interface CsvRowIssue {
  rowNumber: number;
  term: string;
  message: string;
}

export interface CsvImportResult {
  validRows: CsvImportRow[];
  errors: CsvRowIssue[];
  warnings: CsvRowIssue[];
  skippedCount: number;
}

export interface CategoryBreakdownItem {
  category: string;
  count: number;
  percentage: number;
}

export interface GlossaryHealthStats {
  totalTerms: number;
  verifiedCount: number;
  draftCount: number;
  verifiedPercentage: number;
  acronymsCount: number;
  categoriesBreakdown: CategoryBreakdownItem[];
  unverifiedDrafts: GlossaryTerm[];
}
