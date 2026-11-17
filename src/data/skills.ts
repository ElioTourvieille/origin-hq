// Skills d'agents choisis pour le projet (en plus de ceux du catalogue de stack).
// Un SkillSpec = une source `owner/repo` lisible par `npx skills add` + les noms de skills voulus.

import { stackSkills, type SkillSpec, type StackConfig } from "./stack";

/** Préréglage Origin Studio : dépôt GitHub privé de l'organisation (voir docs/superpowers/specs). */
export const ORIGIN_SKILLS: SkillSpec = {
  source: "ElioTourvieille/origin-hq-skills",
  skills: [
    "origin-studio-workflow",
    "nestjs-feature-module",
    "origin-pr-reviewer",
    "origin-nestjs-reviewer",
    "origin-security-reviewer",
    "origin-analytics-auditor",
    "origin-seed-generator",
    "origin-ui-mockup-checker",
  ],
};

// Ces valeurs finissent en arguments de `npx` (via cmd.exe sous Windows) : on n'accepte que des caractères sûrs.
const SOURCE = /^[A-Za-z0-9][A-Za-z0-9._-]*\/(?!\.\.?$)[A-Za-z0-9._-]+$/;
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,59}$/;
const MAX_SPECS = 20;
const MAX_NAMES = 50;

export const isValidSource = (s: string) => SOURCE.test(s.trim());
export const isValidSkillName = (n: string) => NAME.test(n.trim());

export function mergeSkillSpecs(...lists: SkillSpec[][]): SkillSpec[] {
  const bySource = new Map<string, Set<string>>();
  for (const list of lists)
    for (const spec of list) {
      const names = bySource.get(spec.source) ?? new Set<string>();
      for (const n of spec.skills) names.add(n);
      bySource.set(spec.source, names);
    }
  return [...bySource].map(([source, names]) => ({ source, skills: [...names].sort() })).sort((a, b) => (a.source < b.source ? -1 : a.source > b.source ? 1 : 0));
}

/** Nettoie une saisie : sources et noms valides uniquement, fusionnés, sans spec vide. */
export function cleanSkillSpecs(raw: unknown): SkillSpec[] {
  if (!Array.isArray(raw)) return [];
  const specs: SkillSpec[] = [];
  for (const item of raw.slice(0, MAX_SPECS * 2)) {
    const source = typeof item?.source === "string" ? item.source.trim() : "";
    if (!SOURCE.test(source)) continue;
    const names = Array.isArray(item?.skills) ? item.skills.filter((n: unknown): n is string => typeof n === "string" && NAME.test(n.trim())).map((n: string) => n.trim()).slice(0, MAX_NAMES) : [];
    if (names.length) specs.push({ source, skills: names });
  }
  return mergeSkillSpecs(specs)
    .slice(0, MAX_SPECS)
    .map((s) => ({ source: s.source, skills: s.skills.slice(0, MAX_NAMES) }));
}

/** Tout ce qu'il faut installer pour ce projet : skills de la stack + skills du projet. */
export function projectSkills(cfg: { stack?: StackConfig; skills?: SkillSpec[] }): SkillSpec[] {
  return mergeSkillSpecs(stackSkills(cfg.stack), cfg.skills ?? []);
}
