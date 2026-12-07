import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
// Texte JSX entre balises, et attributs visibles. `(?<!=)>` évite `=>` ; les caractères ( ) ; = écartent le code TypeScript.
// Les motifs travaillent sur le fichier entier : `\s` et `[^…]` couvrent les sauts de ligne, donc un élément
// ou un texte JSX réparti sur plusieurs lignes est vu comme un seul.
const TEXT = /(?<!=)>\s*([^<>{}();=]*[A-Za-zÀ-ÿ]{3,}[^<>{}();=]*?)\s*</g;
const ATTR = /\b(?:placeholder|title|aria-label|alt|label|hint)\s*=\s*"([^"{}]*[A-Za-zÀ-ÿ]{3,}[^"{}]*)"/g;
// Noms propres et termes techniques à garder tels quels.
const ALLOW = new Set(["ROLE.md", "MCP", "Docker", "GitHub", "Claude Code", "Codex", "sbx", "tmux", "HQ", "Origin HQ", "owner/repo", "skill-a, skill-b"]);
const SKIP_FILES = new Set(["src/ui/DebugPanel.tsx"]);

// Remplace les commentaires par des espaces (les sauts de ligne restent, pour garder les numéros de ligne).
// `//` n'est un commentaire que s'il est en début de ligne ou précédé d'un blanc : « https://… » est épargné.
function blankComments(source: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, " ");
  return source.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|\s)\/\/[^\n]*/g, (m, pre: string) => pre + blank(m.slice(pre.length)));
}

export interface Hit {
  line: number;
  text: string;
}

export function scanHardcoded(source: string): Hit[] {
  const ignored = new Set<number>();
  source.split("\n").forEach((l, i) => l.includes("i18n-ignore") && ignored.add(i + 1));
  const code = blankComments(source);
  const found: Hit[] = [];
  for (const re of [TEXT, ATTR]) {
    for (const m of code.matchAll(re)) {
      const text = m[1].replace(/\s+/g, " ").trim();
      if (!text || ALLOW.has(text)) continue;
      const first = code.slice(0, m.index).split("\n").length;
      const last = first + m[0].split("\n").length - 1;
      // `i18n-ignore` sur n'importe quelle ligne du motif (balise ouvrante comprise) l'exempte.
      if ([...ignored].some((n) => n >= first && n <= last)) continue;
      const line = first + (m[0].slice(0, m[0].indexOf(m[1])).match(/\n/g)?.length ?? 0);
      found.push({ line, text });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

export function findHardcoded(source: string): string[] {
  return scanHardcoded(source).map((h) => h.text);
}

test("le détecteur voit le texte en dur mais pas le code", () => {
  assert.deepEqual(findHardcoded("<b>Welcome here</b>"), ["Welcome here"]);
  assert.deepEqual(findHardcoded('<input placeholder="Your name" />'), ["Your name"]);
  assert.deepEqual(findHardcoded("const f = (a: number) => a < b && c > d;"), []);
  assert.deepEqual(findHardcoded("<b>{t('topbar.demo')}</b>"), []);
  assert.deepEqual(findHardcoded('<span title="x">ROLE.md</span>'), []);
  assert.deepEqual(findHardcoded("<b>{/* Welcome here */}</b>\n// <b>Welcome here</b>\n<a href=\"https://x.io\">{t('a')}</a>"), []);
  assert.deepEqual(findHardcoded("<b>Welcome here</b> {/* i18n-ignore */}"), []);
  assert.deepEqual(findHardcoded("<b>Plain</b>\n<b>Welcome here</b> {/* i18n-ignore */}"), ["Plain"]);
});

test("le détecteur voit le JSX réparti sur plusieurs lignes", () => {
  const multi = "<button\n  type=\"button\"\n  {...props}\n>\n  Restart\n</button>";
  assert.deepEqual(findHardcoded(multi), ["Restart"]);
  assert.deepEqual(scanHardcoded(multi), [{ line: 5, text: "Restart" }]);
  assert.deepEqual(findHardcoded("<Button\n  onClick={go}\n>\n  Allow all\n  blocked sites\n</Button>"), ["Allow all blocked sites"]);
  assert.deepEqual(findHardcoded('<input\n  className="x"\n  placeholder="Your name"\n  alt = "Big logo"\n/>'), ["Your name", "Big logo"]);
});

test("le même texte via t() n'est pas signalé, même sur plusieurs lignes", () => {
  assert.deepEqual(findHardcoded("<button\n  {...props}\n>\n  {t('restart')}\n</button>"), []);
  assert.deepEqual(findHardcoded('<input\n  placeholder={t("a.b")}\n  title={t("a.c")}\n/>'), []);
  assert.deepEqual(findHardcoded("<button\n  {...props}\n>\n  {t('x')} {n}\n</button>"), []);
  assert.deepEqual(findHardcoded("<button\n  {...props}\n>\n  ×\n</button>\n<i>42</i>"), []);
  assert.deepEqual(findHardcoded("const f = (a: number) =>\n  a < b && c > d;"), []);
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
    for (const h of scanHardcoded(readFileSync(file, "utf8"))) hits.push(`${rel}:${h.line}: ${h.text}`);
  }
  assert.deepEqual(hits, []);
});

// src/office : les infobulles et libellés ARIA passent par t(). (Les enseignes en pixel art de draw/ sont du décor.)
const OFFICE_TEXT = /\b(?:title|sub|tooltip|aria-label|ariaLabel)\s*[:=]\s*(?:\{\s*)?["'`]([^"'`$]*[A-Za-zÀ-ÿ]{3,}[^"'`$]*)["'`]/g;

export function scanOfficeHardcoded(source: string): Hit[] {
  const ignored = new Set<number>();
  source.split("\n").forEach((l, i) => l.includes("i18n-ignore") && ignored.add(i + 1));
  const code = blankComments(source);
  const found: Hit[] = [];
  for (const m of code.matchAll(OFFICE_TEXT)) {
    const first = code.slice(0, m.index).split("\n").length;
    const last = first + m[0].split("\n").length - 1;
    if ([...ignored].some((n) => n >= first && n <= last)) continue;
    found.push({ line: first, text: m[1].replace(/\s+/g, " ").trim() });
  }
  return found;
}

export function findOfficeHardcoded(source: string): string[] {
  return scanOfficeHardcoded(source).map((h) => h.text);
}

test("le détecteur d'office voit les infobulles en dur", () => {
  assert.deepEqual(findOfficeHardcoded('return { title: "Plan wall" };'), ["Plan wall"]);
  assert.deepEqual(findOfficeHardcoded('<div aria-label="Pixel view" />'), ["Pixel view"]);
  assert.deepEqual(findOfficeHardcoded("return { title: t('office.planWall') };"), []);
  assert.deepEqual(findOfficeHardcoded("title: `${a} · ${b}`"), []);
  assert.deepEqual(findOfficeHardcoded('return {\n  title:\n    "Plan wall",\n};'), ["Plan wall"]);
  assert.deepEqual(findOfficeHardcoded('// title: "Plan wall"\nreturn 1;'), []);
});

test("aucun texte d'infobulle en dur dans src/office", () => {
  const hits: string[] = [];
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
    });
  for (const file of files(join(root, "src/office"))) {
    const rel = relative(root, file).replaceAll("\\", "/");
    for (const h of scanOfficeHardcoded(readFileSync(file, "utf8"))) hits.push(`${rel}:${h.line}: ${h.text}`);
  }
  assert.deepEqual(hits, []);
});
