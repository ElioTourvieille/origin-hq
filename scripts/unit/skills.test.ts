import { test } from "node:test";
import assert from "node:assert/strict";
import { ORIGIN_SKILLS, cleanSkillSpecs, mergeSkillSpecs, projectSkills } from "../../src/data/skills";

test("mergeSkillSpecs fusionne par source, trie et dédoublonne", () => {
  const merged = mergeSkillSpecs([{ source: "b/x", skills: ["z", "a"] }], [{ source: "a/y", skills: ["k"] }, { source: "b/x", skills: ["a", "m"] }]);
  assert.deepEqual(merged, [{ source: "a/y", skills: ["k"] }, { source: "b/x", skills: ["a", "m", "z"] }]);
});

test("cleanSkillSpecs refuse les sources et noms dangereux", () => {
  assert.deepEqual(cleanSkillSpecs("nope"), []);
  assert.deepEqual(cleanSkillSpecs([{ source: "evil; rm -rf /", skills: ["a"] }]), []);
  assert.deepEqual(cleanSkillSpecs([{ source: "o/r", skills: ["ok", "bad name", "$(x)"] }]), [{ source: "o/r", skills: ["ok"] }]);
  assert.deepEqual(cleanSkillSpecs([{ source: "o/r", skills: [] }]), []);
});

test("cleanSkillSpecs fusionne deux entrées de la même source", () => {
  assert.deepEqual(cleanSkillSpecs([{ source: "o/r", skills: ["a"] }, { source: "o/r", skills: ["b"] }]), [{ source: "o/r", skills: ["a", "b"] }]);
});

test("le préréglage Origin pointe vers le dépôt de skills interne", () => {
  assert.equal(ORIGIN_SKILLS.source, "ElioTourvieille/origin-hq-skills");
  assert.ok(ORIGIN_SKILLS.skills.includes("origin-studio-workflow"));
  assert.equal(ORIGIN_SKILLS.skills.length, 8);
});

test("projectSkills ajoute les skills du projet à ceux de la stack", () => {
  const out = projectSkills({ stack: { frameworks: [{ id: "nextjs" }], tools: {} }, skills: [{ source: "o/r", skills: ["a"] }] });
  assert.ok(out.some((s) => s.source === "o/r"));
  assert.ok(out.some((s) => s.source === "vercel/next.js"));
  assert.deepEqual(projectSkills({}), []);
});

test("cleanSkillSpecs (utilisé par updateSkills et le chargement de config) écarte les entrées malveillantes", () => {
  assert.deepEqual(cleanSkillSpecs([{ source: "owner/repo; rm -rf /", skills: ["a"] }]), []);
  assert.deepEqual(cleanSkillSpecs([{ source: "-x/y", skills: ["a"] }]), []);
  assert.deepEqual(cleanSkillSpecs([{ source: "o/r", skills: ["--flag", "ok"] }]), [{ source: "o/r", skills: ["ok"] }]);
  assert.deepEqual(cleanSkillSpecs([null, 3, { source: 5 }, { source: "o/r" }]), []);
});

test("cleanSkillSpecs : cas limites de sources et de noms", () => {
  const ok = (source: unknown, skills: unknown = ["a"]) => cleanSkillSpecs([{ source, skills }]);
  assert.deepEqual(ok("-o/r"), []); // tiret en tête
  assert.deepEqual(ok("o/.."), []); // dépôt « .. »
  assert.deepEqual(ok("o/."), []); // dépôt « . »
  assert.deepEqual(ok("o/r/extra"), []); // `/` en trop
  assert.deepEqual(ok("o/..x"), [{ source: "o/..x", skills: ["a"] }]);
  assert.deepEqual(ok(42), []);
  assert.deepEqual(ok("o/r", [1, null, {}]), []); // noms non-chaînes
  assert.deepEqual(ok("o/r", "a"), []); // skills non tableau
  assert.deepEqual(cleanSkillSpecs({ source: "o/r", skills: ["a"] }), []); // liste non tableau
  assert.deepEqual(ok("  o/r  ", ["  a  "]), [{ source: "o/r", skills: ["a"] }]); // trim
  assert.deepEqual(ok("o/r", ["x".repeat(60)]).length, 1);
  assert.deepEqual(ok("o/r", ["x".repeat(61)]), []); // nom de 61 caractères
});

test("cleanSkillSpecs : plafonds de 20 sources et de 50 noms par source", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ source: `o/r${String(i).padStart(2, "0")}`, skills: ["a"] }));
  const out = cleanSkillSpecs(many);
  assert.equal(out.length, 20);
  assert.equal(out[0].source, "o/r00");
  const names = Array.from({ length: 80 }, (_, i) => `s${String(i).padStart(2, "0")}`);
  assert.equal(cleanSkillSpecs([{ source: "o/r", skills: names }])[0].skills.length, 50);
  assert.equal(cleanSkillSpecs([{ source: "o/r", skills: names.slice(0, 40) }, { source: "o/r", skills: names.slice(40) }])[0].skills.length, 50);
});
