// Pure helper (no UI/Pixi imports) so unit tests can load it on Node 20, which has no global `navigator`.
import { t } from "../i18n";

export function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}${t("kit.ago.s")}`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}${t("kit.ago.m")}`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}${t("kit.ago.h")}` : `${Math.floor(h / 24)}${t("kit.ago.d")}`;
}
