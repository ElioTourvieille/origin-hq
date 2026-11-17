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
