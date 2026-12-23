import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  useConfig,
} from "@forge/react";
import { invoke } from "@forge/bridge";
import type { GlossaryTerm } from "../shared/types";

interface MacroTermPayload {
  ok: boolean;
  term: GlossaryTerm | null;
}

const TermCardMacro: React.FC = () => {
  const config = useConfig() as { termQuery?: string } | undefined;
  const termQuery = config?.termQuery ?? "";
  const [payload, setPayload] = useState<MacroTermPayload | null>(null);

  useEffect(() => {
    void invoke<MacroTermPayload>("getTermForMacro", { termQuery }).then(setPayload);
  }, [termQuery]);

  if (!payload) {
    return <Spinner size="small" />;
  }

  if (!termQuery) {
    return (
      <SectionMessage appearance="information">
        <Text>Edit this ClearGlossary Term Card macro to choose a term or acronym.</Text>
      </SectionMessage>
    );
  }

  if (!payload.term) {
    return (
      <SectionMessage appearance="warning">
        <Text>Term "{termQuery}" was not found in this space glossary.</Text>
      </SectionMessage>
    );
  }

  const { term } = payload;

  return (
    <Stack space="space.100">
      <Inline space="space.100" alignBlock="center">
        <Heading as="h4">{term.term}</Heading>
        <Lozenge appearance={term.status === "verified" ? "success" : "moved"}>
          {term.status}
        </Lozenge>
        <Lozenge appearance="default">{term.category}</Lozenge>
      </Inline>
      {term.aliases.length > 0 && (
        <Text>Also known as: {term.aliases.join(", ")}</Text>
      )}
      <Text>{term.definition}</Text>
      <Text>Owner: {term.owner}</Text>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <TermCardMacro />
  </React.StrictMode>
);
