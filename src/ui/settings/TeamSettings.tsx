import { useState } from "react";
import { nextAgentName } from "../../data/names";
import { t } from "../../i18n";
import { CLI_LABEL, type AgentCli, type AgentConfig, type AgentMode } from "../../data/types";
import { officeActions, useOffice } from "../../store/office";
import { agentPalette } from "../../theme/tokens";
import { Field, Portrait, SectionTitle } from "../kit";
import { CommitInput } from "./controls";
import { RemoveAgentDialog } from "./RemoveAgentDialog";

export function CliSelect({ value, onChange }: { value: AgentCli; onChange: (v: AgentCli) => void }) {
  return (
    <select className="field" value={value} onChange={(e) => onChange(e.target.value as AgentCli)} aria-label={t("settings.team.codingAgent")}>
      {(Object.keys(CLI_LABEL) as AgentCli[]).map((c) => (
        <option key={c} value={c}>
          {CLI_LABEL[c]}
        </option>
      ))}
    </select>
  );
}
export const ROLE_SUGGESTIONS = ["Developer", "QA", "Designer", "Docs", "DevOps", "Security"];

export function TeamSettings() {
  const team = useOffice((s) => s.snap?.config.team);
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<AgentConfig | null>(null);
  if (!team) return null;
  return (
    <div className="flex flex-col gap-5">
      <section>
        <SectionTitle>{t(team.length === 1 ? "settings.team.title.one" : "settings.team.title.other", { n: team.length })}</SectionTitle>
        <p className="mb-3 text-[14px] text-muted">
          {t("settings.team.intro")}
        </p>
        <div className="flex flex-col gap-2">
          {team.map((a) => (
            <AgentRow key={a.id} agent={a} expanded={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} onRemove={() => setRemoving(a)} />
          ))}
        </div>
      </section>
      <AddAgent />
      {removing && <RemoveAgentDialog agent={removing} onClose={() => setRemoving(null)} />}
    </div>
  );
}

function AgentRow({ agent, expanded, onToggle, onRemove }: { agent: AgentConfig; expanded: boolean; onToggle: () => void; onRemove: () => void }) {
  const set = (patch: Parameters<typeof officeActions.updateAgent>[1]) => officeActions.updateAgent(agent.id, patch);
  return (
    <div className="border-[3px] border-line bg-paper">
      <div className="grid grid-cols-[40px_1fr_1fr_150px_130px_auto] items-end gap-2.5 p-2.5">
        <Portrait color={agent.color} lead={agent.isLead} />
        <Field label={t("settings.team.name")}>
          <CommitInput className="field" value={agent.name} onCommit={(v) => v.trim() && set({ name: v.trim() })} />
        </Field>
        <Field label={t("settings.team.role")}>
          {agent.isLead ? (
            <div className="field flex h-9 items-center bg-cream-2">{t("settings.team.lead")}</div>
          ) : (
            <CommitInput className="field" value={agent.role} list="role-suggestions" onCommit={(v) => v.trim() && set({ role: v.trim() })} />
          )}
        </Field>
        <Field label={t("settings.team.agent")}>
          <CliSelect value={agent.cli} onChange={(cli) => set({ cli })} />
        </Field>
        <Field label={t("settings.team.runsIn")}>
          <select className="field" value={agent.mode} onChange={(e) => set({ mode: e.target.value as AgentMode })}>
            <option value="sandbox">{t("settings.team.sandbox")}</option>
            <option value="local">{t("settings.team.local")}</option>
          </select>
        </Field>
        <div className="flex gap-1.5">
          <button className="btn px-2 text-[13px]" aria-expanded={expanded} onClick={onToggle}>
            {expanded ? t("settings.team.less") : t("settings.team.more")}
          </button>
          {!agent.isLead && (
            <button
              className="btn px-2 text-[13px] text-red"
              onClick={onRemove}
            >
              {t("settings.team.remove")}
            </button>
          )}
        </div>
      </div>
      {agent.mode === "local" && (
        <div className="border-t-2 border-dashed border-cream-3 px-3 py-1 text-[12px] text-muted">
          {t("settings.team.localNote.before")} <code>{agent.cli}</code> {t("settings.team.localNote.after")}
        </div>
      )}
      {expanded && (
        <div className="grid grid-cols-2 gap-3 border-t-[3px] border-line bg-cream p-3">
          <Field label={t("settings.team.colour")}>
            <div className="flex flex-wrap gap-1.5">
              {agentPalette.map((c) => (
                <button
                  key={c}
                  className="h-6 w-6 border-[3px] border-line"
                  style={{ background: c, outline: c === agent.color ? "3px solid var(--color-line)" : undefined, outlineOffset: 1 }}
                  aria-label={t("settings.team.colourValue", { color: c })}
                  onClick={() => set({ color: c })}
                />
              ))}
            </div>
          </Field>
          <Field label={t("settings.team.model")} hint={t("settings.team.modelHint")}>
            <CommitInput
              className="field"
              value={agent.model}
              placeholder={t("settings.team.modelDefault", { cli: CLI_LABEL[agent.cli] })}
              list={agent.cli === "codex" ? "codex-models" : "claude-models"}
              onCommit={(v) => set({ model: v.trim() })}
            />
          </Field>
          <Field label={t("settings.team.skills")} hint={t("settings.team.skillsHint")}>
            <CommitInput
              className="field"
              value={agent.skills.join(", ")}
              onCommit={(v) => set({ skills: v.split(",").map((s) => s.trim()).filter(Boolean) })}
            />
          </Field>
          <div className="col-span-2">
            <Field label={t("settings.team.folder")} hint={t("settings.team.folderHint")}>
              <CommitInput
                className="field font-term text-[17px]"
                value={agent.workspacePath ?? ""}
                placeholder={t("settings.team.folderPlaceholder", { id: agent.id })}
                onCommit={(v) => set({ workspacePath: v.trim() || null })}
              />
            </Field>
          </div>
          <div className="col-span-2">
            <Field label="ROLE.md" hint={t("settings.team.roleMdHint")}>
              <CommitInput multiline className="field h-[120px] resize-y font-term text-[17px] leading-tight" value={agent.roleMd} onCommit={(v) => set({ roleMd: v })} />
            </Field>
          </div>
        </div>
      )}
    </div>
  );
}

function AddAgent() {
  const [name, setName] = useState("");
  const [role, setRole] = useState("Developer");
  const [cli, setCli] = useState<AgentCli>("claude");
  const [mode, setMode] = useState<AgentMode>("sandbox");
  const team = useOffice((s) => s.snap?.config.team) ?? [];
  const suggested = nextAgentName(team.map((a) => a.name));
  const add = () => {
    officeActions.addAgent({ name: name.trim() || suggested, role, cli, mode });
    setName("");
  };
  return (
    <section className="border-[3px] border-dashed border-line p-3">
      <SectionTitle>{t("settings.team.addTitle")}</SectionTitle>
      <form
        className="grid grid-cols-[1fr_1fr_150px_130px_auto] items-end gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Field label={t("settings.team.name")}>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={suggested} />
        </Field>
        <Field label={t("settings.team.role")}>
          <input className="field" value={role} list="role-suggestions" onChange={(e) => setRole(e.target.value)} />
        </Field>
        <Field label={t("settings.team.agent")}>
          <CliSelect value={cli} onChange={setCli} />
        </Field>
        <Field label={t("settings.team.runsIn")}>
          <select className="field" value={mode} onChange={(e) => setMode(e.target.value as AgentMode)}>
            <option value="sandbox">{t("settings.team.sandbox")}</option>
            <option value="local">{t("settings.team.local")}</option>
          </select>
        </Field>
        <button className="btn" type="submit">
          {t("settings.team.add")}
        </button>
      </form>
      <p className="mt-2 text-[12px] text-muted">
        {t("settings.team.addNote")}
      </p>
      <datalist id="codex-models">
        <option value="gpt-5.6-sol" />
      </datalist>
      <datalist id="claude-models">
        <option value="opus" />
        <option value="sonnet" />
        <option value="haiku" />
      </datalist>
      <datalist id="role-suggestions">
        {ROLE_SUGGESTIONS.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
    </section>
  );
}
