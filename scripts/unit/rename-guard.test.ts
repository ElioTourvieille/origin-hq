import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const FORBIDDEN = /jsm|javascript.?mastery/i;
const SKIP_PATH = /^(LICENSE|pnpm-lock\.yaml|context\/|docs\/superpowers\/|docs\/images\/|assets\/brand\/|scripts\/unit\/rename-guard\.test\.ts)/;
const BINARY = /\.(png|jpe?g|gif|ico|webp)$/i;
const CREDIT = "Basé sur [JSM HQ]";

test("plus aucune trace de JSM hors crédits", () => {
  const files = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
  const hits: string[] = [];
  for (const f of files) {
    if (SKIP_PATH.test(f) || BINARY.test(f)) continue;
    readFileSync(join(root, f), "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (FORBIDDEN.test(line) && !(f === "README.md" && line.includes(CREDIT))) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 100)}`);
      });
  }
  assert.deepEqual(hits, []);
});
