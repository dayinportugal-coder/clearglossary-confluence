import React, { useCallback, useEffect, useState } from "react";
import ForgeReconciler, {
  Badge,
  Button,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
} from "@forge/react";
import { invoke } from "@forge/bridge";
import type { GlossaryHealthStats, GlossaryTerm, TermStatus } from "../shared/types";

interface GlossaryPayload {
  ok: boolean;
  spaceKey: string;
  terms: GlossaryTerm[];
  totalCount: number;
  stats: GlossaryHealthStats;
}

const LETTERS = ["ALL", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];

const SpaceGlossaryPage: React.FC = () => {
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [stats, setStats] = useState<GlossaryHealthStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<TermStatus | "all">("all");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [newTerm, setNewTerm] = useState("");
  const [newAliases, setNewAliases] = useState("");
  const [newCategory, setNewCategory] = useState("Engineering");
  const [newDefinition, setNewDefinition] = useState("");
  const [newStatus, setNewStatus] = useState<TermStatus>("verified");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invoke<GlossaryPayload>("getSpaceGlossary", {
        filter: { query, letter, status: statusFilter },
      });
      if (res.ok) {
        setTerms(res.terms);
        setStats(res.stats);
      }
    } finally {
      setLoading(false);
    }
  }, [query, letter, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAddTerm = async () => {
    setFeedback(null);
    const res = await invoke<{ ok: boolean; error?: string }>("upsertGlossaryTerm", {
      input: {
        term: newTerm,
        aliases: newAliases
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        category: newCategory,
        definition: newDefinition,
        status: newStatus,
      },
    });
    if (!res.ok) {
      setFeedback(res.error ?? "Could not save glossary term.");
      return;
    }
    setNewTerm("");
    setNewAliases("");
    setNewDefinition("");
    setShowForm(false);
    setFeedback("Glossary term saved.");
    await load();
  };

  const handleDelete = async (id: string) => {
    await invoke("deleteGlossaryTerm", { id });
    setFeedback("Term removed from space glossary.");
    await load();
  };

  return (
    <Stack space="space.250">
      <Inline spread="space-between" alignBlock="center">
        <Stack space="space.050">
          <Heading as="h2">ClearGlossary — Team Glossary</Heading>
          <Text>
            Shared terminology, acronyms, and verified definitions stored 100% inside Atlassian Forge.
          </Text>
        </Stack>
        <Button appearance="primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close Form" : "Add Term"}
        </Button>
      </Inline>

      {stats && (
        <Inline space="space.200">
          <Badge>{stats.totalTerms} Terms</Badge>
          <Lozenge appearance="success">{stats.verifiedPercentage}% Verified</Lozenge>
          <Lozenge appearance="inprogress">{stats.acronymsCount} Acronyms</Lozenge>
          <Lozenge appearance="moved">{stats.draftCount} Drafts</Lozenge>
        </Inline>
      )}

      {feedback && (
        <SectionMessage appearance="information">
          <Text>{feedback}</Text>
        </SectionMessage>
      )}

      {showForm && (
        <Stack space="space.150">
          <Heading as="h4">New Glossary Term</Heading>
          <Textfield
            name="term"
            placeholder="Term or Acronym (e.g., SLA, RBAC)"
            value={newTerm}
            onChange={(e) => setNewTerm(e.target.value)}
          />
          <Textfield
            name="aliases"
            placeholder="Aliases (comma-separated, e.g., Service Level Agreement)"
            value={newAliases}
            onChange={(e) => setNewAliases(e.target.value)}
          />
          <Textfield
            name="category"
            placeholder="Category (Engineering, Product, Operations, Finance, Security)"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          />
          <TextArea
            name="definition"
            placeholder="Clear, concise definition for the team"
            value={newDefinition}
            onChange={(e) => setNewDefinition(e.target.value)}
          />
          <Inline space="space.100">
            <Button
              appearance={newStatus === "verified" ? "primary" : "subtle"}
              onClick={() => setNewStatus("verified")}
            >
              Verified
            </Button>
            <Button
              appearance={newStatus === "draft" ? "primary" : "subtle"}
              onClick={() => setNewStatus("draft")}
            >
              Draft
            </Button>
            <Button appearance="primary" onClick={handleAddTerm}>
              Save Term
            </Button>
          </Inline>
        </Stack>
      )}

      <Inline space="space.150" alignBlock="center">
        <Textfield
          name="search"
          placeholder="Search terms, aliases, definitions, or categories..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button
          appearance={statusFilter === "all" ? "primary" : "subtle"}
          onClick={() => setStatusFilter("all")}
        >
          All
        </Button>
        <Button
          appearance={statusFilter === "verified" ? "primary" : "subtle"}
          onClick={() => setStatusFilter("verified")}
        >
          Verified
        </Button>
        <Button
          appearance={statusFilter === "draft" ? "primary" : "subtle"}
          onClick={() => setStatusFilter("draft")}
        >
          Drafts
        </Button>
      </Inline>

      <Inline space="space.050" shouldWrap>
        {LETTERS.map((l) => (
          <Button
            key={l}
            spacing="compact"
            appearance={letter === l ? "primary" : "subtle"}
            onClick={() => setLetter(l)}
          >
            {l}
          </Button>
        ))}
      </Inline>

      {loading ? (
        <Spinner size="medium" />
      ) : terms.length === 0 ? (
        <SectionMessage appearance="information">
          <Text>No glossary terms match your current filter.</Text>
        </SectionMessage>
      ) : (
        <Stack space="space.150">
          {terms.map((item) => (
            <Stack key={item.id} space="space.050">
              <Inline spread="space-between" alignBlock="center">
                <Inline space="space.100" alignBlock="center">
                  <Heading as="h4">{item.term}</Heading>
                  <Lozenge appearance={item.status === "verified" ? "success" : "moved"}>
                    {item.status}
                  </Lozenge>
                  <Lozenge appearance="default">{item.category}</Lozenge>
                </Inline>
                <Button
                  spacing="compact"
                  appearance="subtle"
                  onClick={() => handleDelete(item.id)}
                >
                  Remove
                </Button>
              </Inline>
              {item.aliases.length > 0 && (
                <Text>Aliases: {item.aliases.join(", ")}</Text>
              )}
              <Text>{item.definition}</Text>
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <SpaceGlossaryPage />
  </React.StrictMode>
);
