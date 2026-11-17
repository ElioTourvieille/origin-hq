import { test } from "node:test";
import assert from "node:assert/strict";
import { fr } from "../../src/i18n/fr";
import { t } from "../../src/i18n";
import { reviewStyle, stateStyle } from "../../src/theme/tokens";

test("t() remplace les variables", () => {
  assert.equal(t("skills.count.other", { n: 3 }), "3 skills");
});

test("aucune valeur vide, aucune variable orpheline", () => {
  for (const [k, v] of Object.entries(fr)) {
    assert.ok(v.trim().length > 0, `${k} est vide`);
    assert.ok(!/\{\s*\}/.test(v), `${k} contient {} vide`);
  }
});

test("libellés d'état en français", () => {
  assert.equal(stateStyle.working.label, "En cours");
  assert.equal(stateStyle["needs-input"].label, "Attend une réponse");
  assert.equal(stateStyle["in-review"].label, "En revue");
  assert.equal(stateStyle["review-passed"].label, "Revue validée");
  assert.equal(stateStyle.idle.label, "Inactif");
  assert.equal(reviewStyle.pending.label, "En file");
  assert.equal(reviewStyle.reviewing.label, "En revue");
  assert.equal(reviewStyle["changes-requested"].label, "Modifications");
  assert.equal(reviewStyle.passed.label, "Validée");
});

const VARS = (v: string) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const BAD_VAR = /\{[^}\w]|\{\w*[^}\w\s{][^}]*\}|\{\s+\w+|\w+\s+\}/;

test("variables : pas d'accolade mal formée, interpolation complète", () => {
  for (const [k, v] of Object.entries(fr)) {
    assert.ok(!BAD_VAR.test(v), `${k} a une variable mal formée`);
    const vars = Object.fromEntries(VARS(v).map((n) => [n, "X"]));
    assert.ok(!/\{\w+\}/.test(t(k as keyof typeof fr, vars)), `${k} garde une variable après interpolation`);
  }
});

test("les paires .one/.other ont les mêmes variables", () => {
  const keys = Object.keys(fr);
  for (const k of keys.filter((x) => x.endsWith(".one"))) {
    const other = k.replace(/\.one$/, ".other") as keyof typeof fr;
    assert.ok(other in fr, `${k} n'a pas de .other`);
    assert.deepEqual(VARS(fr[k as keyof typeof fr]), VARS(fr[other]), `${k} et ${other} n'ont pas les mêmes variables`);
  }
});
