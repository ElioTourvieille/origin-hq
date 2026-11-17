import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// projectHome() lives under the home folder: point it at a temp dir before loading the module.
process.env.HOME = process.env.USERPROFILE = mkdtempSync(join(tmpdir(), "hq-skills-"));
const { ensureSkillCache, prepareSkills } = await import("../../server/skills");
const { projectHome } = await import("../../server/paths");

const specs = [
  { source: "a/ok", skills: ["one"] },
  { source: "b/bad", skills: ["two"] },
  { source: "c/ok", skills: ["three"] },
];

// Fake installer: writes the skill folder like `skills add` would, fails for b/bad.
const calls: string[] = [];
const fake = async (dir: string, spec: { source: string; skills: string[] }) => {
  calls.push(spec.source);
  if (spec.source === "b/bad") return `${spec.source}: no access`;
  for (const n of spec.skills) {
    mkdirSync(join(dir, ".claude/skills", n), { recursive: true });
    writeFileSync(join(dir, ".claude/skills", n, "SKILL.md"), n);
  }
  return null;
};

test("une source en échec n'annule pas les autres, et seule elle est retentée", async () => {
  const slug = "partial";
  await assert.rejects(ensureSkillCache(slug, specs, fake), /b\/bad: no access/);
  const dir = join(projectHome(slug), "skills-cache");
  assert.ok(existsSync(join(dir, ".claude/skills/one/SKILL.md")));
  assert.ok(existsSync(join(dir, ".claude/skills/three/SKILL.md")));
  calls.length = 0;
  await assert.rejects(ensureSkillCache(slug, specs, fake));
  assert.deepEqual(calls, ["b/bad"]);
  assert.ok(existsSync(join(dir, ".claude/skills/one/SKILL.md"))); // not wiped to retry
});

test("prepareSkills copie les sources installées même si une autre échoue", async () => {
  const slug = "prep";
  const ws = mkdtempSync(join(tmpdir(), "hq-ws-"));
  await assert.rejects(ensureSkillCache(slug, specs, fake));
  const r = await prepareSkills(slug, ws, [specs[0], specs[2]]); // all cached: no install needed
  assert.equal(r.error, null);
  assert.equal(r.count, 2);
  assert.ok(existsSync(join(ws, ".claude/skills/one/SKILL.md")));
});

test("retirer une source vide le cache puis réinstalle ce qui reste", async () => {
  const slug = "removed";
  await ensureSkillCache(slug, [specs[0], specs[2]], fake);
  calls.length = 0;
  await ensureSkillCache(slug, [specs[0]], fake);
  assert.deepEqual(calls, ["a/ok"]);
  assert.ok(!existsSync(join(projectHome(slug), "skills-cache", ".claude/skills/three")));
});
