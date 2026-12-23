import React from "react";
import ForgeReconciler, { Label, Stack, Textfield } from "@forge/react";

const TermCardConfig: React.FC = () => {
  return (
    <Stack space="space.100">
      <Label labelFor="termQuery">Glossary term or acronym</Label>
      <Textfield
        name="termQuery"
        id="termQuery"
        placeholder="e.g., SLA, RBAC, SOC 2"
      />
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <TermCardConfig />
  </React.StrictMode>
);
