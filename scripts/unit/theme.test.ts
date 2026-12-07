import { test } from "node:test";
import assert from "node:assert/strict";
import { fr } from "../../src/i18n/fr";
import { THEME_CHOICES, THEME_EVENT, applyTheme, currentTheme, savedThemeChoice } from "../../src/theme/theme";
import { shade } from "../../src/office/engine/shade";

// Pas de DOM sous Node : le strict nécessaire pour applyTheme().
const dataset: Record<string, string> = {};
const events: string[] = [];
Object.assign(globalThis, {
  document: { documentElement: { dataset } },
  window: { dispatchEvent: (e: CustomEvent<string>) => events.push(e.detail) },
  CustomEvent: class<T> {
    constructor(
      public type: string,
      init: { detail: T },
    ) {
      this.detail = init.detail;
    }
    detail: T;
  },
});

test("chaque thème a son libellé et son indice en français", () => {
  for (const { id } of THEME_CHOICES) {
    assert.ok(`settings.project.theme.${id}` in fr, `settings.project.theme.${id} manque`);
    assert.ok(`settings.project.theme.${id}Hint` in fr, `settings.project.theme.${id}Hint manque`);
  }
});

test("sans localStorage, le choix par défaut est auto", () => {
  assert.equal(savedThemeChoice(), "auto");
});

test("Classique ne recolore rien", () => {
  applyTheme("classic");
  assert.equal(currentTheme(), "classic");
  assert.equal(dataset.theme, undefined);
  assert.equal(shade("#f0dfc2"), "#f0dfc2");
});

test("Nuit assombrit les surfaces mais garde les lumières", () => {
  applyTheme("night");
  assert.equal(currentTheme(), "night");
  assert.equal(dataset.theme, "night");
  assert.deepEqual(events, ["night"]);
  const wall = shade("#f0dfc2");
  assert.notEqual(wall, "#f0dfc2");
  assert.ok(parseInt(wall.slice(1, 3), 16) < 0xf0, "la surface doit être plus sombre");
  assert.equal(shade("#ffec27"), "#ffec27", "un jaune vif reste allumé");
  assert.equal(shade("#ffffff"), "#ffffff", "le blanc (texte) reste blanc");
  assert.equal(shade("not-a-colour"), "not-a-colour");
  applyTheme("classic");
  assert.deepEqual(events, ["night", "classic"]);
});

test("auto suit le mode sombre du système", () => {
  (globalThis.window as unknown as { matchMedia: (q: string) => { matches: boolean } }).matchMedia = () => ({ matches: true });
  applyTheme("auto");
  assert.equal(currentTheme(), "night");
  (globalThis.window as unknown as { matchMedia: (q: string) => { matches: boolean } }).matchMedia = () => ({ matches: false });
  applyTheme("auto");
  assert.equal(currentTheme(), "classic");
});
