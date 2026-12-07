import { useState } from "react";
import { t } from "../../i18n";
import { DEFAULT_OFFICE_NAME, OFFICE_NAME_MAX } from "../../data/names";
import { FONT_STYLES, savedFont, setFont, type FontStyle } from "../../theme/fonts";
import { playChime, setSoundEnabled, soundEnabled } from "../../store/alerts";
import { THEME_CHOICES, savedThemeChoice, setThemeChoice, type ThemeChoice } from "../../theme/theme";
import { officeActions, useOffice } from "../../store/office";
import { Field, SectionTitle } from "../kit";
import { CommitInput, Toggle } from "./controls";

const FONT_TEXT = {
  pixel: [t("settings.project.font.pixel"), t("settings.project.font.pixelHint")],
  clean: [t("settings.project.font.clean"), t("settings.project.font.cleanHint")],
  mono: [t("settings.project.font.mono"), t("settings.project.font.monoHint")],
} as const satisfies Record<FontStyle, readonly [string, string]>;

const THEME_TEXT = {
  auto: [t("settings.project.theme.auto"), t("settings.project.theme.autoHint")],
  classic: [t("settings.project.theme.classic"), t("settings.project.theme.classicHint")],
  night: [t("settings.project.theme.night"), t("settings.project.theme.nightHint")],
} as const satisfies Record<ThemeChoice, readonly [string, string]>;

function ThemePicker() {
  const [choice, setChoice] = useState(savedThemeChoice);
  return (
    <section className="border-[3px] border-line bg-paper p-3">
      <SectionTitle>{t("settings.project.themeTitle")}</SectionTitle>
      <Field label={t("settings.project.themeLabel")} hint={t("settings.project.themeHint")}>
        <select
          className="field w-[320px]"
          value={choice}
          onChange={(e) => {
            const next = e.target.value as ThemeChoice;
            setThemeChoice(next);
            setChoice(next);
          }}
        >
          {THEME_CHOICES.map((th) => (
            <option key={th.id} value={th.id}>
              {THEME_TEXT[th.id][0]} · {THEME_TEXT[th.id][1]}
            </option>
          ))}
        </select>
      </Field>
    </section>
  );
}

function FontPicker() {
  const [font, setCurrent] = useState(savedFont);
  return (
    <section className="border-[3px] border-line bg-paper p-3">
      <SectionTitle>{t("settings.project.fontTitle")}</SectionTitle>
      <Field label={t("settings.project.fontLabel")} hint={t("settings.project.fontHint")}>
        <select
          className="field w-[320px]"
          value={font}
          onChange={(e) => {
            const f = e.target.value as FontStyle;
            setFont(f);
            setCurrent(f);
          }}
        >
          {FONT_STYLES.map((f) => (
            <option key={f.id} value={f.id}>
              {FONT_TEXT[f.id][0]} · {FONT_TEXT[f.id][1]}
            </option>
          ))}
        </select>
      </Field>
    </section>
  );
}

function SoundPicker() {
  const [on, setOn] = useState(soundEnabled);
  return (
    <section className="border-[3px] border-line bg-paper p-3">
      <SectionTitle>{t("settings.project.soundTitle")}</SectionTitle>
      <Field label={t("settings.project.soundLabel")} hint={t("settings.project.soundHint")}>
        <div className="flex items-center gap-3">
          <Toggle
            checked={on}
            label={t("settings.project.soundToggle")}
            onChange={(v) => {
              setSoundEnabled(v);
              setOn(v);
            }}
          />
          <button className="btn text-[14px]" onClick={() => playChime()}>
            {t("settings.project.soundTest")}
          </button>
        </div>
      </Field>
    </section>
  );
}

export function ProjectSettings() {
  const project = useOffice((s) => s.snap?.config.project);
  if (!project) return null;
  return (
    <div className="flex flex-col gap-5">
      <ThemePicker />
      <FontPicker />
      <SoundPicker />
      <section className="grid grid-cols-2 gap-3 border-[3px] border-line bg-paper p-3">
        <div className="col-span-2">
          <SectionTitle>{t("settings.project.title")}</SectionTitle>
        </div>
        <Field label={t("settings.project.name")}>
          <CommitInput className="field" value={project.name} onCommit={(v) => v.trim() && officeActions.updateProject({ name: v.trim() })} />
        </Field>
        <Field label={t("settings.project.officeName")} hint={t("settings.project.officeNameHint", { max: OFFICE_NAME_MAX })}>
          <CommitInput
            className="field"
            maxLength={OFFICE_NAME_MAX}
            value={project.officeName ?? ""}
            placeholder={DEFAULT_OFFICE_NAME}
            onCommit={(v) => officeActions.updateProject({ officeName: v.trim() })}
          />
        </Field>
        <Field label={t("settings.project.repo")} hint={t("settings.project.repoHint")}>
          <CommitInput className="field font-term text-[17px]" value={project.repo} onCommit={(v) => v.trim() && officeActions.updateProject({ repo: v.trim() })} />
        </Field>
        <Field label={t("settings.project.localPath")}>
          <CommitInput className="field font-term text-[17px]" value={project.path} onCommit={(v) => v.trim() && officeActions.updateProject({ path: v.trim() })} />
        </Field>
        <Field label={t("settings.project.port")} hint={t("settings.project.portHint")}>
          <CommitInput
            className="field font-term text-[17px]"
            value={String(project.hqPort)}
            onCommit={(v) => {
              const n = Number(v);
              if (Number.isInteger(n) && n > 1023 && n < 65536) officeActions.updateProject({ hqPort: n });
            }}
          />
        </Field>
      </section>
      <section>
        <SectionTitle>{t("settings.project.languageTitle")}</SectionTitle>
        <Toggle
          checked={project.agentLanguage === "fr"}
          onChange={(v) => officeActions.updateProject({ agentLanguage: v ? "fr" : "en" })}
          label={t("settings.project.languageLabel")}
        />
        <p className="mt-1 text-[13px] text-muted">{t("settings.project.languageHint")}</p>
      </section>
      <section>
        <SectionTitle>{t("settings.project.plan")}</SectionTitle>
        <Toggle checked={!!project.exportPlan} onChange={(v) => officeActions.updateProject({ exportPlan: v })} label={t("settings.project.exportPlan")} />
        <p className="mt-1 text-[13px] text-muted">
          {t("settings.project.planNote")}
        </p>
      </section>
      <section className="text-[13px] text-muted">
        <SectionTitle>{t("settings.project.security")}</SectionTitle>
        <ul className="list-disc pl-5">
          <li>{t("settings.project.securityBind")}</li>
          <li>{t("settings.project.securityToken")}</li>
          <li>{t("settings.project.securityEnv")}</li>
        </ul>
      </section>
    </div>
  );
}
