import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from "@forge/react";
import { invoke } from "@forge/bridge";
import type { ScannedTermMatch } from "../shared/types";

interface ScanPayload {
  ok: boolean;
  pageTitle?: string;
  matches: ScannedTermMatch[];
  error?: string;
}

const PageBylineView: React.FC = () => {
  const [data, setData] = useState<ScanPayload | null>(null);

  useEffect(() => {
    void invoke<ScanPayload>("scanCurrentPage", {}).then(setData);
  }, []);

  if (!data) {
    return <Spinner size="medium" />;
  }

  if (!data.ok) {
    return (
      <SectionMessage appearance="warning">
        <Text>{data.error ?? "Unable to scan this Confluence page."}</Text>
      </SectionMessage>
    );
  }

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Heading as="h4">Glossary Terms on Page</Heading>
        <Lozenge appearance="inprogress">{data.matches.length} detected</Lozenge>
      </Inline>

      {data.matches.length === 0 ? (
        <SectionMessage appearance="information">
          <Text>No space glossary terms were detected on this page.</Text>
        </SectionMessage>
      ) : (
        <Stack space="space.150">
          {data.matches.map((match) => (
            <Stack key={match.term.id} space="space.050">
              <Inline space="space.100" alignBlock="center">
                <Heading as="h5">{match.term.term}</Heading>
                <Lozenge appearance={match.term.status === "verified" ? "success" : "moved"}>
                  {match.term.status}
                </Lozenge>
                <Lozenge appearance="default">{match.term.category}</Lozenge>
                <Lozenge appearance="new">{match.occurrences}x</Lozenge>
              </Inline>
              <Text>{match.term.definition}</Text>
            </Stack>
          ))}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <PageBylineView />
  </React.StrictMode>
);
