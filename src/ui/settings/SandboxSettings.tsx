import { useState } from "react";
import { t } from "../../i18n";
import { SERVICE_KEYS, type BasePolicy, type SbxRule } from "../../data/types";
import { officeActions, useOffice } from "../../store/office";
import { Dot, Field, SectionTitle } from "../kit";
import { ChipList, CommitInput, isDomain } from "./controls";
import { ResourcesSection } from "./ResourcesSection";

const BASE: Record<BasePolicy, string> = {
  "allow-all": t("settings.sandbox.base.allow-all"),
  balanced: t("settings.sandbox.base.balanced"),
  "deny-all": t("settings.sandbox.base.deny-all"),
  unknown: t("settings.sandbox.base.unknown"),
};

const SOURCE: Record<SbxRule["source"], string> = { hq: "HQ", kit: t("settings.sandbox.source.kit"), org: t("settings.sandbox.source.org"), cli: t("settings.sandbox.source.cli") };

/** Add / remove service keys for one scope (an agent's sandbox, or every sandbox). */
function KeyEditor({ keys, onSet, onRemove, disabled }: { keys: string[]; onSet: (service: string, value: string) => void; onRemove: (s: string) => void; disabled?: string }) {
  const [service, setService] = useState<string>(SERVICE_KEYS[0]);
  const [value, setValue] = useState("");
  return (
    <div>
      <ul className="mb-2 flex flex-wrap gap-1.5">
        {keys.length === 0 && <li className="text-[13px] text-muted">{t("settings.sandbox.noKeys")}</li>}
        {keys.map((k) => (
          <li key={k} className="chip font-term text-[15px]">
            {k} <span className="text-muted">••••</span>
            <button className="ml-1 text-[12px]" aria-label={t("settings.sandbox.removeKey", { key: k })} onClick={() => window.confirm(t("settings.sandbox.removeKeyConfirm", { key: k })) && onRemove(k)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {disabled ? (
        <p className="text-[12px] text-muted">{disabled}</p>
      ) : (
        <form
          className="grid grid-cols-[150px_1fr_auto] items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!value) return;
            onSet(service, value);
            setValue("");
          }}
        >
          <Field label={t("settings.sandbox.service")}>
            <select className="field" value={service} onChange={(e) => setService(e.target.value)}>
              {SERVICE_KEYS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label={t("settings.sandbox.keyToken")}>
            <input className="field" type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <button className="btn" type="submit" disabled={!value}>
            {t("settings.sandbox.store")}
          </button>
        </form>
      )}
    </div>
  );
}

export function SandboxSettingsTab({ initialAgentId }: { initialAgentId?: string }) {
  const snap = useOffice((s) => s.snap);
  const live = useOffice((s) => s.live);
  const [agentId, setAgentId] = useState(initialAgentId ?? snap?.config.team[0]?.id ?? "");
  if (!snap) return null;
  const agent = snap.config.team.find((a) => a.id === agentId) ?? snap.config.team[0];
  if (!agent) return null;
  const sb = agent.sandbox;
  const sbx = snap.sbx;
  const state = sbx.agents[agent.id];
  const status = snap.agents.find((a) => a.agentId === agent.id);
  const sandboxExists = !!status?.session.sandbox || !!state?.rules.length;
  const update = (patch: Parameters<typeof officeActions.updateSandbox>[1]) => officeActions.updateSandbox(agent.id, patch);
  const port = snap.config.project.hqPort;

  const copyToAll = () => {
    for (const a of snap.config.team) if (a.id !== agent.id) officeActions.updateSandbox(a.id, { allow: [...sb.allow], deny: [...sb.deny] });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {snap.config.team.map((a) => (
          <button key={a.id} className="btn flex items-center gap-1.5 text-[14px]" aria-pressed={a.id === agent.id} onClick={() => setAgentId(a.id)}>
            <Dot color={a.color} size={8} /> {a.name}
          </button>
        ))}
        <button className="btn ml-auto text-[13px]" onClick={() => officeActions.refreshSbx()} title={t("settings.sandbox.refreshHint")}>
          {t("settings.sandbox.refresh")}
        </button>
      </div>

      {agent.mode === "local" && (
        <p className="border-[3px] border-orange bg-warn-soft px-3 py-2 text-[14px]">
          {t("settings.sandbox.localWarning", { name: agent.name })}
        </p>
      )}

      <h3 className="-mb-2 text-[18px] font-bold">{t("settings.sandbox.thisAgent")}</h3>

      <ResourcesSection agent={agent} status={status} team={snap.config.team} machine={snap.setup.machine} />

      <section className="border-[3px] border-line bg-paper p-3">
        <div className="flex items-center justify-between">
          <SectionTitle>{t("settings.sandbox.networkTitle", { name: agent.name })}</SectionTitle>
          <button className="btn mb-2 px-2 text-[12px]" onClick={copyToAll} title={t("settings.sandbox.copyAllHint")}>
            {t("settings.sandbox.copyAll")}
          </button>
        </div>
        <p className="mb-3 text-[13px] text-muted">
          {t("settings.sandbox.networkIntro", { policy: t(`settings.sandbox.baseShort.${sbx.basePolicy}`) })}{" "}
          <code className="font-term text-[15px]">{"sbx policy allow/deny network --sandbox"}</code>.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t("settings.sandbox.allowed")}>
            <ChipList items={sb.allow} onChange={(allow) => update({ allow })} placeholder={"registry.npmjs.org"} validate={isDomain} />
          </Field>
          <Field label={t("settings.sandbox.blocked")}>
            <ChipList items={sb.deny} onChange={(deny) => update({ deny })} placeholder={"*.googleapis.com"} validate={isDomain} />
          </Field>
        </div>
        {state?.syncError && <p className="mt-2 border-2 border-red bg-danger-soft px-2 py-1 text-[13px] text-red">sbx: {state.syncError}</p>}
        <div className="mt-3">
          <div className="mb-1 text-[13px] font-semibold">{live ? t("settings.sandbox.rulesLive") : t("settings.sandbox.rulesDemo")}</div>
          {!sandboxExists ? (
            <p className="text-[12px] text-muted">{t("settings.sandbox.noSandboxYet", { name: agent.name })}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {state?.rules.length === 0 && <li className="text-[12px] text-muted">{t("settings.sandbox.noRules")}</li>}
              {state?.rules.map((r) =>
                r.resources.map((res) => (
                  <li key={`${r.id}-${res}`} className="chip font-term text-[14px]" style={{ background: r.decision === "allow" ? "var(--color-ok-soft)" : "var(--color-danger-soft)" }} title={t("settings.sandbox.ruleTitle", { decision: r.decision === "allow" ? t("settings.sandbox.ruleAllow") : t("settings.sandbox.ruleDeny"), source: SOURCE[r.source] })}>
                    {r.decision === "allow" ? "✓" : "✗"} {res} <span className="text-[11px] text-muted">{SOURCE[r.source]}</span>
                  </li>
                )),
              )}
            </ul>
          )}
        </div>
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.sandbox.keysOnly", { name: agent.name })}</SectionTitle>
        <p className="mb-2 text-[13px] text-muted">
          {t("settings.sandbox.keysOnlyIntro.before", { name: agent.name })}{" "}
          <code className="font-term text-[15px]">{"sbx secret set"}</code> {t("settings.sandbox.keysOnlyIntro.after")}
        </p>
        <KeyEditor
          keys={state?.keys ?? []}
          disabled={sandboxExists ? undefined : t("settings.sandbox.keysDisabled", { name: agent.name })}
          onSet={(service, value) => officeActions.setSecret(agent.id, service, value)}
          onRemove={(service) => officeActions.removeSecret(agent.id, service)}
        />
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.sandbox.envTitle")}</SectionTitle>
        <p className="mb-2 text-[13px] text-muted">
          {t("settings.sandbox.envIntro.before")} <code className="font-term text-[15px]">{"KEY=value"}</code> {t("settings.sandbox.envIntro.after")}
        </p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate border-2 border-line bg-cream px-2 py-0.5 font-term text-[16px]" title={state?.envFile.path}>
            {state?.envFile.path ?? "—"}
          </code>
          <button className="btn text-[13px]" onClick={() => officeActions.openEnvFile(agent.id)}>
            {state?.envFile.exists ? t("settings.sandbox.open") : t("settings.sandbox.createOpen")}
          </button>
        </div>
        <p className="mt-2 text-[12px] font-semibold text-warn">{t("settings.sandbox.envWarning")}</p>
      </section>

      <h3 className="-mb-2 mt-2 text-[18px] font-bold">{t("settings.sandbox.machine")}</h3>
      <p className="-mt-3 text-[13px] text-muted">{t("settings.sandbox.machineNote")}</p>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.sandbox.basePolicy")}</SectionTitle>
        <p className="text-[15px]">{BASE[sbx.basePolicy]}</p>
        <p className="mt-1 text-[12px] text-muted">
          {t("settings.sandbox.baseNote.set")} <code className="font-term text-[14px]">{"sbx policy init"}</code>
          {t("settings.sandbox.baseNote.change")} <code className="font-term text-[14px]">{"sbx policy reset"}</code>
          {t("settings.sandbox.baseNote.consequence")} <code className="font-term text-[14px]">localhost:{port}</code> {t("settings.sandbox.baseNote.and")}{" "}
          <code className="font-term text-[14px]">host.docker.internal:{port}</code> {t("settings.sandbox.baseNote.reach")}{" "}
          <a className="underline" href="https://docs.docker.com/ai/sandboxes/security/" target="_blank" rel="noreferrer">
            {t("settings.sandbox.docsLink")}
          </a>
        </p>
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.sandbox.upstreamProxy")}</SectionTitle>
        <Field label={t("settings.sandbox.proxyUrl")} hint={t("settings.sandbox.proxyHint")}>
          <CommitInput className="field font-term text-[17px]" value={sbx.proxy ?? ""} placeholder={"http://proxy.internal:3128"} onCommit={(v) => officeActions.setProxy(v.trim() || null)} />
        </Field>
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.sandbox.keysAll")}</SectionTitle>
        <KeyEditor keys={sbx.globalKeys} onSet={(service, value) => officeActions.setSecret(null, service, value)} onRemove={(service) => officeActions.removeSecret(null, service)} />
      </section>
    </div>
  );
}
