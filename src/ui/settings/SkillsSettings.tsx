import { useState } from "react";
import { t } from "../../i18n";
import { ORIGIN_SKILLS, cleanSkillSpecs, isValidSkillName, isValidSource, mergeSkillSpecs } from "../../data/skills";
import type { SkillSpec } from "../../data/stack";
import { officeActions, useOffice } from "../../store/office";
import { SectionTitle } from "../kit";

/** Skills des agents : préréglage Origin + n'importe quelle source GitHub `owner/repo`. */
export function SkillsSettings() {
  const specs = useOffice((s) => s.snap?.config.skills) ?? [];
  const [source, setSource] = useState("");
  const [names, setNames] = useState("");
  const save = (next: SkillSpec[]) => officeActions.updateSkills(next);
  const nameList = names.split(",").map((n) => n.trim()).filter(Boolean);
  const draft = cleanSkillSpecs([{ source: source.trim(), skills: nameList }]);
  const invalid = (source.trim() !== "" && !isValidSource(source)) || nameList.some((n) => !isValidSkillName(n));
  const add = () => {
    if (!draft.length) return;
    save(mergeSkillSpecs(specs, draft));
    setSource("");
    setNames("");
  };

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-[14px] text-muted">{t("settings.skills.intro")}</p>

      <section>
        <SectionTitle>{t("settings.skills.listTitle")}</SectionTitle>
        {specs.length === 0 && <p className="text-[13px] text-muted">{t("settings.skills.empty")}</p>}
        {specs.map((s) => (
          <div key={s.source} className="mb-2 flex flex-wrap items-center gap-2 border-[3px] border-line bg-paper p-2">
            <span className="font-term text-[17px]">{s.source}</span>
            <span className="chip font-term text-[14px]" title={s.skills.join(", ")}>
              {t(s.skills.length === 1 ? "skills.count.one" : "skills.count.other", { n: s.skills.length })}
            </span>
            <span className="flex-1 truncate text-[13px] text-muted">{s.skills.join(", ")}</span>
            <button className="btn text-[13px]" aria-label={t("settings.skills.removeSource", { source: s.source })} onClick={() => save(specs.filter((x) => x.source !== s.source))}>
              {t("settings.skills.remove")}
            </button>
          </div>
        ))}
        <button className="btn text-[13px]" onClick={() => save(mergeSkillSpecs(specs, [ORIGIN_SKILLS]))}>
          {t("settings.skills.restoreOrigin")}
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3 border-[3px] border-line bg-paper p-3">
        <div className="col-span-2">
          <SectionTitle>{t("settings.skills.addTitle")}</SectionTitle>
        </div>
        <label className="flex flex-col gap-1 text-[14px]">
          {t("settings.skills.sourceLabel")}
          <input className="field font-term text-[17px]" value={source} placeholder="owner/repo" onChange={(e) => setSource(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-[14px]">
          {t("settings.skills.namesLabel")}
          <input className="field font-term text-[17px]" value={names} placeholder="skill-a, skill-b" onChange={(e) => setNames(e.target.value)} />
        </label>
        {invalid && (
          <p role="alert" className="col-span-2 m-0 text-[13px] text-red">
            {t("settings.skills.invalid")}
          </p>
        )}
        <div className="col-span-2">
          <button className="btn text-[13px]" disabled={!draft.length} onClick={add}>
            {t("settings.skills.add")}
          </button>
        </div>
      </section>
      <p className="m-0 text-[13px] text-muted">{t("settings.skills.hint")}</p>
    </div>
  );
}
