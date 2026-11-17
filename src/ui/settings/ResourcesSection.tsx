import { useEffect, useState } from "react";
import { t } from "../../i18n";
import type { AgentConfig, AgentStatus, MachineInfo } from "../../data/types";
import { officeActions } from "../../store/office";
import { SectionTitle } from "../kit";
import { effective, fmtGb, maxMemory, sbxDefault, sizeMismatch, teamBudget } from "../resources";

/** CPU + memory for one agent's sandbox, plus the whole team's budget. */
export function ResourcesSection({ agent, status, team, machine }: { agent: AgentConfig; status: AgentStatus | undefined; team: AgentConfig[]; machine: MachineInfo }) {
  const r = agent.sandbox.resources;
  const custom = r.cpus !== null || r.memoryGb !== null;
  const def = sbxDefault(machine);
  const eff = effective(r, machine);
  const maxMem = maxMemory(machine);
  // Sliders keep a local draft and save on release, so dragging doesn't spam the server.
  const [draft, setDraft] = useState(eff);
  useEffect(() => setDraft(eff), [eff.cpus, eff.memoryGb]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (next: { cpus: number; memoryGb: number }) => officeActions.updateSandbox(agent.id, { resources: next });

  const budget = teamBudget(team, machine);
  const session = status?.session;
  const mismatch = session ? sizeMismatch(r, session, machine) : false;

  return (
    <section className="border-[3px] border-ink bg-white p-3">
      <SectionTitle>{t("settings.resources.title")}</SectionTitle>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("settings.resources.sizeLabel")}>
        <button
          className="btn whitespace-normal px-2.5 py-1.5 text-left"
          role="radio"
          aria-checked={!custom}
          aria-pressed={!custom}
          onClick={() => officeActions.updateSandbox(agent.id, { resources: { cpus: null, memoryGb: null } })}
        >
          <div>{t("settings.resources.sbxDefault")}</div>
          <div className="text-[12px] font-normal text-muted">
            {t("settings.resources.sbxDefaultDetail", { cpus: def.cpus, mem: fmtGb(def.memoryGb) })}
          </div>
        </button>
        <button
          className="btn whitespace-normal px-2.5 py-1.5 text-left"
          role="radio"
          aria-checked={custom}
          aria-pressed={custom}
          onClick={() => save({ cpus: Math.min(4, machine.cpus), memoryGb: Math.min(4, maxMem) })}
        >
          <div>{t("settings.resources.custom")}</div>
          <div className="text-[12px] font-normal text-muted">{t("settings.resources.customHint")}</div>
        </button>
      </div>

      {custom && (
        <div className="mt-3 grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-[14px]">
            <span className="flex justify-between font-semibold">
              {t("settings.resources.cpus")} <span className="font-term text-[17px]">{t("settings.resources.cpusOf", { n: draft.cpus, max: machine.cpus })}</span>
            </span>
            <input
              type="range" min={1} max={machine.cpus} step={1} value={draft.cpus} className="accent-[#29adff]"
              onChange={(e) => setDraft({ ...draft, cpus: Number(e.target.value) })}
              onPointerUp={() => save(draft)} onKeyUp={() => save(draft)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[14px]">
            <span className="flex justify-between font-semibold">
              {t("settings.resources.memory")} <span className="font-term text-[17px]">{t("settings.resources.memoryOf", { n: fmtGb(draft.memoryGb), max: fmtGb(maxMem) })}</span>
            </span>
            <input
              type="range" min={0.5} max={maxMem} step={0.5} value={draft.memoryGb} className="accent-[#29adff]"
              onChange={(e) => setDraft({ ...draft, memoryGb: Number(e.target.value) })}
              onPointerUp={() => save(draft)} onKeyUp={() => save(draft)}
            />
          </label>
        </div>
      )}

      <div className={`mt-3 border-2 px-2.5 py-1.5 text-[13px] ${budget.overMemory ? "border-orange bg-[#fff1d6]" : "border-cream-3 bg-cream"}`}>
        <b>{t("settings.resources.team")}</b>{" "}
        {t(budget.count === 1 ? "settings.resources.budget.one" : "settings.resources.budget.other", { n: budget.count, cpus: budget.cpus, mem: fmtGb(budget.memoryGb), total: fmtGb(machine.memoryGb) })}
        {budget.overMemory && <div className="text-[#a35d00]">{t("settings.resources.overMemory")}</div>}
      </div>

      {agent.mode === "sandbox" && session?.sandbox && (
        <div className={`mt-3 flex items-center gap-2 text-[13px] ${mismatch ? "border-2 border-orange bg-[#fff1d6] px-2.5 py-1.5" : "text-muted"}`}>
          <span className="flex-1">
            {t("settings.resources.nowHas", { cpus: session.sandbox.cpus, mem: fmtGb(session.sandbox.memoryGb) })}
            {mismatch && ` ${t("settings.resources.mismatch")}`}
          </span>
          {mismatch && (
            <button
              className="btn px-2 text-[12px]"
              onClick={() =>
                window.confirm(
                  t("settings.resources.recreateConfirm", { name: agent.name, cpus: eff.cpus, mem: fmtGb(eff.memoryGb) }),
                ) && officeActions.recreateSandbox(agent.id)
              }
            >
              {t("settings.resources.recreate")}
            </button>
          )}
        </div>
      )}
      {agent.mode === "sandbox" && !session?.sandbox && <p className="mt-2 text-[12px] text-muted">{t("settings.resources.appliedOnStart", { name: agent.name })}</p>}
    </section>
  );
}
