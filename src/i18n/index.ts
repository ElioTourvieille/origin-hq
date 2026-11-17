import { fr } from "./fr";

export type I18nKey = keyof typeof fr;

/** Texte français pour une clé ; `{nom}` est remplacé par `vars.nom`. */
export function t(key: I18nKey, vars?: Record<string, string | number>): string {
  const raw: string = fr[key];
  return vars ? raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`)) : raw;
}
