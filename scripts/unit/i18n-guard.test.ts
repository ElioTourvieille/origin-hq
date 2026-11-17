import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
// Texte JSX entre balises, et attributs visibles. `(?<!=)>` évite `=>` ; les caractères ( ) ; = écartent le code TypeScript.
const TEXT = /(?<!=)>\s*([^<>{}\n();=]*[A-Za-zÀ-ÿ]{3,}[^<>{}\n();=]*?)\s*</g;
const ATTR = /\b(?:placeholder|title|aria-label|label|hint)="([^"{}]*[A-Za-z]{3,}[^"{}]*)"/g;
// Noms propres et termes techniques à garder tels quels.
const ALLOW = new Set(["ROLE.md", "MCP", "Docker", "GitHub", "Claude Code", "Codex", "sbx", "tmux", "HQ", "Origin HQ", "owner/repo", "skill-a, skill-b"]);
const SKIP_FILES = new Set(["src/ui/DebugPanel.tsx"]);

export function findHardcoded(source: string): string[] {
  const found: string[] = [];
  source.split("\n").forEach((line) => {
    if (line.includes("i18n-ignore")) return;
    for (const re of [TEXT, ATTR]) {
      re.lastIndex = 0;
      for (const m of line.matchAll(re)) {
        const text = m[1].trim();
        if (text && !ALLOW.has(text)) found.push(text);
      }
    }
  });
  return found;
}

test("le détecteur voit le texte en dur mais pas le code", () => {
  assert.deepEqual(findHardcoded("<b>Welcome here</b>"), ["Welcome here"]);
  assert.deepEqual(findHardcoded('<input placeholder="Your name" />'), ["Your name"]);
  assert.deepEqual(findHardcoded("const f = (a: number) => a < b && c > d;"), []);
  assert.deepEqual(findHardcoded("<b>{t('topbar.demo')}</b>"), []);
  assert.deepEqual(findHardcoded('<span title="x">ROLE.md</span>'), []);
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

test("aucun texte d'interface en dur", () => {
  const scope = join(root, process.env.I18N_SCOPE ?? "src/ui");
  const hits: string[] = [];
  for (const file of walk(scope)) {
    const rel = relative(root, file).replaceAll("\\", "/");
    if (SKIP_FILES.has(rel)) continue;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => findHardcoded(line).forEach((txt) => hits.push(`${rel}:${i + 1}: ${txt}`)));
  }
  assert.deepEqual(hits, []);
});
