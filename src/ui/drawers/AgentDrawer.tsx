import { useEffect, useState, type ReactNode } from "react";
import { t } from "../../i18n";
import { CLI_LABEL, HUMAN_ID, type AccessRequest, type AgentConfig, type AgentStatus, type OfficeSnapshot } from "../../data/types";
import { officeActions, useOffice } from "../../store/office";
import { ui, type AgentTab } from "../../store/ui";
import { ago, Dot, Portrait, ReviewChip, SectionTitle, StateChip, Tabs, useNow } from "../kit";
import { DrawerHeader } from "./Drawer";
import { PortBanner, PortsRow } from "./Ports";
import { TerminalView } from "./TerminalView";


export function AgentDrawer({ id, initialTab }: { id: string; initialTab?: AgentTab }) {
  const snap = useOffice((s) => s.snap);
  const [tab, setTab] = useState<AgentTab>(initialTab ?? "terminal");
  const agent = snap?.config.team.find((a) => a.id === id);
  const status = snap?.agents.find((a) => a.agentId === id);
  if (!snap || !agent || !status) {
    return (
      <>
        <DrawerHeader>
          <b>{t("drawer.agent.removed")}</b>
        </DrawerHeader>
      </>
    );
  }
  const unread = snap.messages.filter((m) => m.toId === id).length;
  const access = snap.accessRequests?.find((r) => r.agentId === id && r.status === "pending");

  return (
    <>
      <DrawerHeader>
        <Portrait color={agent.color} lead={agent.isLead} size={36} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <b className="text-[18px]">{agent.name}</b>
            <StateChip state={status.state} />
          </div>
          <div className="truncate font-term text-[17px] text-muted">
            {agent.role} · {CLI_LABEL[agent.cli]}{agent.model ? ` ${agent.model}` : ""} · {agent.mode === "sandbox" ? "Docker Sandbox" : t("drawer.agent.modeLocal")}
          </div>
        </div>
      </DrawerHeader>
      <SessionBar agent={agent} status={status} />
      {access ? (
        <AccessCard request={access} agent={agent} />
      ) : (
        status.note && (
          <div className={`border-b-[3px] border-line px-3 py-1.5 text-[14px] ${status.state === "needs-input" ? "bg-danger-soft text-red" : "bg-cream-2"}`}>
            {status.note}
            {status.state === "needs-input" && <span className="ml-2 text-muted">{t("drawer.agent.answerInTerminal")}</span>}
          </div>
        )
      )}
      <BlockedRequests agent={agent} />
      <PortBanner agent={agent} status={status} />
      <div className="border-b-[3px] border-line px-3 py-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "terminal", label: t("drawer.agent.tab.terminal") },
            { id: "shell", label: t("drawer.agent.tab.shell") },
            { id: "task", label: t("drawer.agent.tab.task") },
            { id: "sandbox", label: t("drawer.agent.tab.sandbox") },
            { id: "messages", label: `${t("drawer.agent.tab.messages")}${unread ? ` · ${unread}` : ""}` },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "terminal" &&
          (status.session.state === "running" ? (
            <TerminalView agentId={id} />
          ) : (
            <NotRunning agent={agent} status={status} />
          ))}
        {tab === "shell" && <ShellTab agent={agent} status={status} />}
        {tab === "task" && <TaskTab snap={snap} agent={agent} taskId={status.currentTaskId} />}
        {tab === "sandbox" && <SandboxTab snap={snap} agent={agent} />}
        {tab === "messages" && <MessagesTab snap={snap} agent={agent} />}
      </div>
    </>
  );
}

/** A plain shell inside the agent's sandbox (Local mode: in its folder), beside the agent's own session. */
function ShellTab({ agent, status }: { agent: AgentConfig; status: AgentStatus }) {
  const running = status.session.state === "running";
  const [n, setN] = useState(0); // bumps to open a fresh shell
  useEffect(() => {
    if (running) officeActions.openShell(agent.id);
  }, [agent.id, running, n]);
  if (!running)
    return <div className="p-4 text-[14px] text-muted">{t("drawer.agent.shellStartFirst", { name: agent.name, where: agent.mode === "sandbox" ? t("drawer.agent.whereSandbox") : t("drawer.agent.whereFolder") })}</div>;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b-[3px] border-line bg-cream-2 px-3 py-1 text-[12px] text-muted">
        <span className="min-w-0 flex-1 truncate">
          {t(agent.mode === "sandbox" ? "drawer.agent.shellInSandbox" : "drawer.agent.shellInFolder", { name: agent.name })}
        </span>
        <button
          className="btn px-2 text-[12px] text-ink"
          onClick={() => {
            officeActions.closeShell(agent.id);
            setN((x) => x + 1);
          }}
        >
          {t("drawer.agent.newShell")}
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <TerminalView agentId={`shell:${agent.id}`} />
      </div>
    </div>
  );
}

/** Requests this agent's sandbox blocked (sbx's approval queue), even ones the agent never asked about. */
function BlockedRequests({ agent }: { agent: AgentConfig }) {
  const approvals = useOffice((s) => s.snap?.sbx.agents[agent.id]?.approvals) ?? [];
  const [open, setOpen] = useState(false);
  // Buttons stay disabled from a click until HQ sends the updated list.
  const [busy, setBusy] = useState(false);
  const listKey = approvals.map((a) => a.id).join(",");
  useEffect(() => setBusy(false), [listKey]);
  if (!approvals.length) return null;
  const act = (id: string, decision: "allow" | "dismiss") => {
    setBusy(true);
    officeActions.answerApproval(agent.id, id, decision);
    window.setTimeout(() => setBusy(false), 15_000); // in case nothing changes (e.g. sbx refused)
  };
  const shown = open ? approvals : approvals.slice(0, 3);
  return (
    <div className="border-b-[3px] border-line bg-warn-soft px-3 py-1.5 text-[13px]">
      <div className="flex items-center gap-2">
        <b className="flex-1">
          {t("drawer.agent.blockedBySandbox", { n: approvals.length })}
        </b>
        <button
          className="text-[12px] underline disabled:opacity-50"
          disabled={busy}
          onClick={() => {
            const hosts = [...new Set(approvals.map((a) => a.title ?? a.host))];
            const list = hosts.slice(0, 15).join("\n") + (hosts.length > 15 ? `\n${t("drawer.agent.andMore", { n: hosts.length - 15 })}` : "");
            if (window.confirm(t("drawer.agent.allowAllConfirm", { n: hosts.length, name: agent.name, list }))) act("all", "allow");
          }}
        >
          {t("drawer.agent.allowAll")}
        </button>
        <button className="text-[12px] underline disabled:opacity-50" disabled={busy} onClick={() => act("all", "dismiss")}>
          {t("drawer.agent.dismissAll")}
        </button>
      </div>
      <ul className="mt-1">
        {shown.map((a) => (
          <li key={a.id} className="flex items-center gap-2 py-0.5">
            <span className="min-w-0 flex-1 truncate font-term text-[16px]" title={`${a.title ?? a.host} — ${a.detail}`}>
              {a.title ?? a.host}
            </span>
            <button className="btn px-1.5 text-[11px]" disabled={busy} onClick={() => act(a.id, "allow")}>
              {t("drawer.agent.allow")}
            </button>
            <button className="btn px-1.5 text-[11px]" disabled={busy} onClick={() => act(a.id, "dismiss")}>
              {t("drawer.agent.dismiss")}
            </button>
          </li>
        ))}
      </ul>
      {approvals.length > 3 && (
        <button className="text-[12px] underline" onClick={() => setOpen(!open)}>
          {open ? t("drawer.agent.showFewer") : t("drawer.agent.showAllN", { n: approvals.length })}
        </button>
      )}
    </div>
  );
}

/** The agent asked (request_access) to reach a domain its sandbox blocks. */
function AccessCard({ request, agent }: { request: AccessRequest; agent: AgentConfig }) {
  return (
    <div className="border-b-[3px] border-line bg-danger-soft px-3 py-2">
      <div className="text-[14px] text-red">
        <b>{agent.name}</b> {t("drawer.agent.wantsToReach")} <b className="font-term text-[17px]">{request.domain}</b>
      </div>
      <div className="mb-2 text-[13px] text-muted">“{request.reason}”</div>
      <div className="flex flex-wrap gap-2">
        <button className="btn px-2 text-[13px]" onClick={() => officeActions.resolveAccess(request.id, "agent")}>
          {t("drawer.agent.allowFor", { name: agent.name })}
        </button>
        <button className="btn px-2 text-[13px]" onClick={() => officeActions.resolveAccess(request.id, "everyone")}>
          {t("drawer.agent.allowEveryone")}
        </button>
        <button className="btn px-2 text-[13px]" onClick={() => officeActions.resolveAccess(request.id, "deny")}>
          {t("drawer.agent.deny")}
        </button>
      </div>
    </div>
  );
}

const SESSION_COLOR = { running: "#00e436", starting: "#29adff", stopped: "#83769c", failed: "#ff004d" } as const;

/** Session state + Start/Stop + the agent's folder. */
function SessionBar({ agent, status }: { agent: AgentConfig; status: AgentStatus }) {
  const s = status.session;
  const live = useOffice((st) => st.live);
  return (
    <div className="flex items-center gap-2 border-b-[3px] border-line bg-cream px-3 py-1.5 text-[13px]">
      <span className={`chip chip-dot ${s.state === "starting" ? "blink" : ""}`} style={{ ["--c" as string]: SESSION_COLOR[s.state] }}>
        {t(`drawer.agent.session.${s.state}`)}
      </span>
      <span className="min-w-0 flex-1 truncate font-term text-[15px] text-muted" title={s.workspace ?? undefined}>
        {s.state === "starting" ? s.detail : (s.workspace ?? "")}
      </span>
      {s.workspace && live && (
        <button className="btn px-2 text-[12px]" onClick={() => officeActions.openWorkspace(agent.id)} title={t("drawer.agent.openFolderHint")}>
          {t("drawer.agent.openFolder")}
        </button>
      )}
      {s.state === "running" && (
        <button
          className="btn px-2 text-[12px]"
          onClick={() => officeActions.restartAgent(agent.id)}
          title={t(agent.mode === "sandbox" ? "drawer.agent.restartHintSandbox" : "drawer.agent.restartHint", { name: agent.name, cli: CLI_LABEL[agent.cli] })}
        >
          {t("drawer.agent.restart")}
        </button>
      )}
      {s.state === "running" || s.state === "starting" ? (
        <button className="btn px-2 text-[12px]" disabled={s.state === "starting"} onClick={() => officeActions.stopAgent(agent.id)}>
          {t("drawer.agent.stop")}
        </button>
      ) : (
        <button className="btn px-2 text-[12px]" onClick={() => officeActions.startAgent(agent.id)}>
          {t("drawer.agent.start")}
        </button>
      )}
    </div>
  );
}

function NotRunning({ agent, status }: { agent: AgentConfig; status: AgentStatus }) {
  const s = status.session;
  const setup = useOffice((st) => st.snap?.setup);
  const blocked = agent.mode === "sandbox" ? !setup?.sandboxReady : !setup?.localReady;
  return (
    <div className="grid h-full place-items-center bg-navy-2 p-6 text-center text-[#dfe6ff]">
      <div className="max-w-[380px]">
        {s.state === "starting" ? (
          <p className="blink font-term text-[22px]">{s.detail ?? t("drawer.agent.starting")}</p>
        ) : (
          <>
            <p className="mb-2 font-term text-[22px]">{s.state === "failed" ? t("drawer.agent.couldNotStart", { name: agent.name }) : t("drawer.agent.notRunning", { name: agent.name })}</p>
            {s.detail && <pre className="mb-3 whitespace-pre-wrap border-2 border-red px-2 py-1 text-left font-term text-[16px] text-[#ffd0dc]">{s.detail}</pre>}
            <p className="mb-4 text-[13px] text-[#9aa6d1]">
              {agent.mode === "sandbox"
                ? t("drawer.agent.startInfoSandbox", { cli: CLI_LABEL[agent.cli] })
                : t("drawer.agent.startInfoLocal", { cli: CLI_LABEL[agent.cli] })}
            </p>
            {agent.cli === "codex" && (
              <p className="mb-4 text-[12px] text-[#ffc14d]">
                {t("drawer.agent.codexTrust")} <b>{"Yes"}</b>, {t("drawer.agent.codexThen")} <b>{"Trust all and continue"}</b>{t("drawer.agent.codexAfter")}
              </p>
            )}
            <p className="hidden">
            </p>
            <div className="flex justify-center gap-2">
              <button className="btn text-ink" onClick={() => officeActions.startAgent(agent.id)}>
                {t("drawer.agent.startName", { name: agent.name })}
              </button>
              {blocked && (
                <button className="btn text-ink" onClick={() => ui.openSetup()}>
                  {t("drawer.agent.setupChecklist")}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TaskTab({ snap, agent, taskId }: { snap: OfficeSnapshot; agent: AgentConfig; taskId: string | null }) {
  const task = taskId ? snap.tasks.find((t) => t.id === taskId) : null;
  const pr = task?.prNumber ? snap.pullRequests.find((p) => p.number === task.prNumber) : null;
  const active = snap.boards.filter((b) => b.status === "active");
  const free = snap.tasks.filter((t) => t.status === "todo" && active.some((b) => b.id === t.boardId));
  const [pick, setPick] = useState("");

  if (agent.isLead) {
    return (
      <div className="scroll-thin h-full overflow-y-auto p-4">
        <SectionTitle>{t("drawer.agent.planning")}</SectionTitle>
        <p className="mb-3 text-[15px]">{t("drawer.agent.planningNote")}</p>
        {active.map((b) => {
          const tasks = snap.tasks.filter((t) => t.boardId === b.id);
          const count = (s: string) => tasks.filter((t) => t.status === s).length;
          return (
            <button key={b.id} className="panel mb-2 block w-full px-3 py-2 text-left" onClick={() => ui.openBoards(b.id)}>
              <b>{b.title}</b>
              <div className="font-term text-[17px] text-muted">
                {t("drawer.agent.counts", { todo: count("todo"), doing: count("in-progress"), review: count("in-review"), done: count("done") })}
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="scroll-thin h-full overflow-y-auto p-4">
      <SectionTitle>{t("drawer.agent.currentTask")}</SectionTitle>
      {task ? (
        <div className="panel mb-4 px-3 py-2">
          <div className="font-term text-[18px] text-muted">{task.id} · {snap.boards.find((b) => b.id === task.boardId)?.title}</div>
          <b className="text-[17px]">{task.title}</b>
          <div className="mt-1 text-[14px]">{t("drawer.agent.status", { status: t(`drawer.taskStatus.${task.status}`) })}{task.note ? ` — ${task.note}` : ""}</div>
          {task.description && <p className="mt-1 whitespace-pre-wrap text-[14px]">{task.description}</p>}
          {!!task.files?.length && (
            <div className="mt-1 text-[13px]">
              {t("drawer.files")} {task.files.map((f) => <code key={f} className="mr-1 bg-cream-2 px-1 font-term text-[15px]">{f}</code>)}
            </div>
          )}
          {task.doneWhen && <div className="mt-1 text-[13px]"><b>{t("drawer.doneWhen")}</b> {task.doneWhen}</div>}
          {task.needs.length > 0 && (
            <div className="text-[14px]">
              {t("drawer.agent.needs")} {task.needs.map((n) => { const st = snap.tasks.find((x) => x.id === n)?.status; return `${n} (${st ? t(`drawer.taskStatus.${st}`) : "?"})`; }).join(", ")}
            </div>
          )}
          {pr && (
            <div className="mt-2 flex items-center gap-2 text-[14px]">
              <button className="font-semibold underline" onClick={() => ui.openPrs()}>
                PR #{pr.number}
              </button>
              <ReviewChip review={pr.review} merged={pr.merged} />
              {pr.openComments > 0 && <span>{t(pr.openComments === 1 ? "drawer.agent.comments.one" : "drawer.agent.comments.other", { n: pr.openComments })}</span>}
            </div>
          )}
        </div>
      ) : (
        <p className="mb-4 text-[15px] text-muted">{t("drawer.agent.noTask")}</p>
      )}
      <SectionTitle>{t("drawer.agent.assignTask")}</SectionTitle>
      <div className="flex gap-2">
        <select className="field" value={pick} onChange={(e) => setPick(e.target.value)} aria-label={t("drawer.agent.taskToAssign")}>
          <option value="">{t("drawer.agent.pickTask")}</option>
          {free.map((t) => (
            <option key={t.id} value={t.id}>
              {t.id} {t.title}
            </option>
          ))}
        </select>
        <button className="btn" disabled={!pick} onClick={() => (officeActions.assignTask(pick, agent.id), setPick(""))}>
          {t("drawer.agent.assign")}
        </button>
      </div>
      <p className="mt-1 text-[12px] text-muted">{t("drawer.agent.assignNote", { name: agent.name })}</p>
    </div>
  );
}

function SandboxTab({ snap, agent }: { snap: OfficeSnapshot; agent: AgentConfig }) {
  const env = snap.environments.find((e) => e.agentId === agent.id);
  const now = useNow(5000);
  const sb = agent.sandbox;
  const actual = snap.agents.find((a) => a.agentId === agent.id)?.session.sandbox;
  const row = (k: string, v: ReactNode) => (
    <div className="grid grid-cols-[140px_1fr] gap-2 border-t border-dashed border-cream-3 py-1.5 text-[14px] first:border-t-0">
      <span className="text-muted">{k}</span>
      <span className="min-w-0 break-words">{v}</span>
    </div>
  );
  return (
    <div className="scroll-thin h-full overflow-y-auto p-4">
      <SectionTitle>{t("drawer.agent.sandboxTitle")}</SectionTitle>
      <div className="panel mb-4 px-3 py-1">
        {row(t("drawer.agent.row.mode"), agent.mode === "sandbox" ? t("drawer.agent.modeSandboxValue") : t("drawer.agent.modeLocalValue"))}
        {row(
          t("drawer.agent.row.resources"),
          <>
            {sb.resources.cpus || sb.resources.memoryGb ? `${sb.resources.cpus ? t("drawer.agent.cpus", { n: sb.resources.cpus }) : t("drawer.agent.cpusAll")} · ${sb.resources.memoryGb ? t("drawer.agent.mem", { n: sb.resources.memoryGb }) : t("drawer.agent.memDefault")}` : t("drawer.agent.sbxDefault")}
            {actual && <span className="text-muted"> {t("drawer.agent.actual", { cpus: actual.cpus, mem: actual.memoryGb })}</span>}
          </>,
        )}
        {row(t("drawer.agent.row.network"), t("drawer.agent.base", { policy: t(`settings.sandbox.baseShort.${snap.sbx.basePolicy}`) }))}
        {row(t("drawer.agent.row.allowed"), sb.allow.length ? sb.allow.join(", ") : "—")}
        {row(t("drawer.agent.row.blocked"), sb.deny.length ? sb.deny.join(", ") : "—")}
        {row(
          t("drawer.agent.row.mcp"),
          agent.mode !== "sandbox" ? (
            <span className="text-muted">{t("drawer.ports.sandboxOnly")}</span>
          ) : (agent.mcp ?? []).length ? (
            (agent.mcp ?? []).map((n) => (
              <span key={n} className="chip mb-1 mr-1 font-term text-[14px]" title={(snap.mcp?.attached[agent.id] ?? []).includes(n) ? t("drawer.agent.mcpAttached") : t("drawer.agent.mcpNext")}>
                {n}
                {(snap.mcp?.attached[agent.id] ?? []).includes(n) ? "" : ` · ${t("drawer.agent.mcpNextShort")}`}
              </span>
            ))
          ) : (
            <button className="text-[13px] underline" onClick={() => ui.openSettings("mcp")}>
              {t("drawer.agent.mcpNone")}
            </button>
          ),
        )}
        {row(t("drawer.agent.row.ports"), <PortsRow agent={agent} running={snap.agents.find((a) => a.agentId === agent.id)?.session.state === "running"} />)}
        {row(t("drawer.agent.row.hqAccess"), <span className="font-term text-[17px]">localhost / host.docker.internal :{snap.config.project.hqPort} {t("drawer.agent.addedByHq")}</span>)}
        {row(
          t("drawer.agent.row.serviceKeys"),
          [...snap.sbx.globalKeys.map((k) => `${k} ${t("drawer.agent.keyAll")}`), ...(snap.sbx.agents[agent.id]?.keys ?? [])].map((k) => (
            <span key={k} className="chip mb-1 mr-1 font-term text-[14px]">
              {k}
            </span>
          )),
        )}
        {row(t("drawer.agent.row.appVars"), snap.sbx.agents[agent.id]?.envFile.exists ? t("drawer.agent.envFileSet") : "—")}
        {row(t("drawer.agent.row.skills"), agent.skills.join(", ") || "—")}
      </div>
      {env && (
        <>
          <SectionTitle>{t("drawer.agent.environment")}</SectionTitle>
          <button className="panel mb-4 block w-full px-3 py-2 text-left" onClick={() => ui.openEnv(env.name)}>
            <div className="font-term text-[17px]">{env.url}</div>
            <div className="text-[14px] text-muted">
              {t(`drawer.env.status.${env.status}`)} · {t("drawer.agent.deployed", { time: ago(env.lastDeployAt, now) })}
            </div>
          </button>
        </>
      )}
      <button className="btn" onClick={() => ui.openSettings("sandbox", agent.id)}>
        {t("drawer.agent.editSandbox")}
      </button>
    </div>
  );
}

function MessagesTab({ snap, agent }: { snap: OfficeSnapshot; agent: AgentConfig }) {
  const now = useNow(1000);
  const [draft, setDraft] = useState("");
  const list = snap.messages.filter((m) => m.fromId === agent.id || m.toId === agent.id);
  const who = (id: string) =>
    id === HUMAN_ID ? { name: t("drawer.agent.you"), color: "#ffec27" } : id === "hq" ? { name: "HQ", color: "#3ee0d0" } : snap.config.team.find((a) => a.id === id);
  const running = snap.agents.find((a) => a.agentId === agent.id)?.session.state === "running";
  const send = () => {
    if (!draft.trim()) return;
    officeActions.sendMessage(agent.id, draft.trim());
    setDraft("");
  };
  return (
    <div className="flex h-full flex-col">
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4">
        <SectionTitle>{t("drawer.agent.messagesTitle")}</SectionTitle>
        <p className="mb-3 text-[13px] text-muted">{t("drawer.agent.messagesNote")}</p>
        {list.length === 0 && <p className="text-[15px] text-muted">{t("drawer.agent.noMessages")}</p>}
        <ul className="flex flex-col gap-2">
          {list.map((m) => {
            const out = m.fromId === agent.id;
            const other = who(out ? m.toId : m.fromId);
            return (
              <li key={m.id} className={`border-2 border-line px-2.5 py-1.5 ${out ? "ml-8 bg-paper" : "mr-8 bg-cream-2"}`}>
                <div className="flex items-center gap-1.5 text-[13px] text-muted">
                  {other && <Dot color={other.color} size={8} />}
                  {t(out ? "drawer.agent.to" : "drawer.agent.from", { name: other?.name ?? "?" })}
                  <span className="ml-auto font-term text-[15px]">{ago(m.at, now)}</span>
                </div>
                <div className="text-[15px]">{m.text}</div>
              </li>
            );
          })}
        </ul>
      </div>
      <form
        className="flex gap-2 border-t-[3px] border-line bg-cream p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("drawer.agent.messagePlaceholder", { name: agent.name })} aria-label={t("drawer.agent.messageAria", { name: agent.name })} />
        <button className="btn" type="submit" disabled={!draft.trim()}>
          {t("drawer.agent.send")}
        </button>
      </form>
      <p className="bg-cream px-2 pb-1.5 text-[11px] text-muted">
        {running ? t("drawer.agent.deliveredNow") : t("drawer.agent.deliveredAfterStart", { name: agent.name })}
      </p>
    </div>
  );
}
