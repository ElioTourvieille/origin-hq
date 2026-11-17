import { test } from "node:test";
import assert from "node:assert/strict";
import { roleMd } from "../../server/agentFiles";
import { newAgent } from "../../server/store";
import type { HqConfig } from "../../src/data/types";

function cfgWith(lang?: "fr" | "en"): HqConfig {
  const agent = newAgent("dev", "Dev", "Developer", "#29adff", false);
  return {
    project: { id: "p", name: "P", repo: "o/p", path: "/tmp/p", hqPort: 7420, ...(lang ? { agentLanguage: lang } : {}) },
    team: [agent],
    workflow: { review: { enabled: false, tool: "human", command: "" }, merge: { by: "human" }, deploy: { enabled: false, tool: "custom", command: "", perAgentEnvironments: false } },
  } as HqConfig;
}

test("consigne de langue ajoutée quand agentLanguage = fr", () => {
  const cfg = cfgWith("fr");
  assert.ok(
    roleMd(cfg.team[0], cfg).includes(
      "Write every message to the user and the team, every commit message, and every PR title and description in French. Keep code, identifiers and branch names in English.",
    ),
  );
});

test("aucune consigne de langue par défaut ou en anglais", () => {
  for (const lang of [undefined, "en" as const]) {
    const cfg = cfgWith(lang);
    assert.doesNotMatch(roleMd(cfg.team[0], cfg), /in French/);
  }
});
