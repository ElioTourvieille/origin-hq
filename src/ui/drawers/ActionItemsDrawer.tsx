import { useEffect, useState } from "react";
import { t } from "../../i18n";
import type { ActionItem } from "../../data/types";
import { officeActions, selectAttention, useOffice } from "../../store/office";
import { ui } from "../../store/ui";
import { ago, Dot, SectionTitle, useNow } from "../kit";
import { DrawerHeader } from "./Drawer";

/** Everything waiting on the user: agents' action items first, then the other things that need them. */
export function ActionItemsDrawer() {
  const snap = useOffice((s) => s.snap);
  const now = useNow(10_000);
  const [showClosed, setShowClosed] = useState(false);
  if (!snap) return null;
  const a = selectAttention(snap);
  const agent = (id: string) => snap.config.team.find((x) => x.id === id);
  const closed = (snap.actionItems ?? [])
    .filter((i) => i.status !== "open")
    .sort((x, y) => (y.closedAt ?? "").localeCompare(x.closedAt ?? ""))
    .slice(0, 20);
  // Waiting items first, then oldest first (what's been waiting longest).
  const open = [...a.items].sort((x, y) => Number(y.waiting) - Number(x.waiting) || x.at.localeCompare(y.at));
  const others = a.asking.length + a.access.length + a.blocked.length + a.readyPrs.length;

  return (
    <>
      <DrawerHeader>
        <b className="text-[18px]">{t("drawer.actions.title")}</b>
        <span className="text-[13px] text-muted">{a.total ? t("drawer.actions.waitingCount", { n: a.total }) : t("drawer.actions.nothing")}</span>
      </DrawerHeader>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4">
        <SectionTitle>{t("drawer.actions.fromAgents")}</SectionTitle>
        {open.length === 0 ? (
          <p className="mb-4 text-[13px] text-muted">{t("drawer.actions.empty")}</p>
        ) : (
          <ul className="mb-4 flex flex-col gap-2">
            {open.map((item) => (
              <Item key={item.id} item={item} from={agent(item.fromId)} now={now} />
            ))}
          </ul>
        )}

        {others > 0 && (
          <>
            <SectionTitle>{t("drawer.actions.alsoWaiting")}</SectionTitle>
            <ul className="mb-4 flex flex-col gap-1.5 text-[14px]">
              {a.asking.map((s) => (
                <Row key={`ask-${s.agentId}`} color={agent(s.agentId)?.color} text={t("drawer.actions.asking", { name: agent(s.agentId)?.name ?? s.agentId })} onOpen={() => ui.openAgent(s.agentId, "terminal")} />
              ))}
              {a.access.map((r) => (
                <Row key={r.id} color={agent(r.agentId)?.color} text={t("drawer.actions.access", { name: agent(r.agentId)?.name ?? r.agentId, domain: r.domain })} onOpen={() => ui.openAgent(r.agentId)} />
              ))}
              {a.blocked.map((b) => (
                <Row
                  key={`blk-${b.agentId}`}
                  color={agent(b.agentId)?.color}
                  text={t(b.count === 1 ? "drawer.actions.blocked.one" : "drawer.actions.blocked.other", { name: agent(b.agentId)?.name ?? b.agentId, n: b.count })}
                  onOpen={() => ui.openAgent(b.agentId)}
                />
              ))}
              {a.blocked.length > 0 && <AllowAllBlocked agentIds={a.blocked.map((b) => b.agentId)} />}
              {a.readyPrs.map((p) =>
                p.url ? (
                  <li key={`pr-${p.number}`} className="flex items-center gap-2 border-[3px] border-line bg-paper px-2.5 py-1.5">
                    <span className="flex-1">
                      PR <b>#{p.number}</b> {p.title} {t("drawer.actions.prReady")}
                    </span>
                    <a className="btn px-2 text-[12px]" href={p.url} target="_blank" rel="noreferrer">
                      {t("drawer.actions.openExternal")}
                    </a>
                  </li>
                ) : (
                  <Row key={`pr-${p.number}`} text={`PR #${p.number} ${p.title} ${t("drawer.actions.prReady")}`} onOpen={() => ui.openPrs()} />
                ),
              )}
            </ul>
          </>
        )}

        {closed.length > 0 && (
          <>
            <button className="text-[13px] underline" onClick={() => setShowClosed(!showClosed)}>
              {showClosed ? t("drawer.actions.hideClosed") : t("drawer.actions.showClosed", { n: closed.length })}
            </button>
            {showClosed && (
              <ul className="mt-2 flex flex-col gap-1 text-[13px] text-muted">
                {closed.map((i) => (
                  <li key={i.id} className="border-t-2 border-dashed border-cream-3 py-1">
                    <span className={i.status === "dismissed" ? "line-through" : ""}>{i.title}</span> · {agent(i.fromId)?.name ?? i.fromId} ·{" "}
                    {t(i.status === "dismissed" ? "drawer.actions.status.dismissed" : "drawer.actions.status.done")} {i.closedAt ? t("drawer.ago", { time: ago(i.closedAt, now) }) : ""}
                    {i.note && <div className="pl-3">“{i.note}”</div>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}

/** Allow every site every agent's sandbox blocked, after one confirm that lists them (issue #40). */
function AllowAllBlocked({ agentIds }: { agentIds: string[] }) {
  const snap = useOffice((s) => s.snap);
  // Disabled from a click until HQ sends the updated lists (or 15 s, in case sbx refused).
  const [busy, setBusy] = useState(false);
  const listKey = agentIds.map((id) => `${id}:${snap?.sbx.agents[id]?.approvals.map((x) => x.id).join(",")}`).join("|");
  useEffect(() => setBusy(false), [listKey]);
  if (!snap) return null;
  const perAgent = agentIds.map((id) => ({
    id,
    name: snap.config.team.find((x) => x.id === id)?.name ?? id,
    hosts: [...new Set((snap.sbx.agents[id]?.approvals ?? []).map((x) => x.title ?? x.host))],
  }));
  const total = perAgent.reduce((n, x) => n + x.hosts.length, 0);
  const allow = () => {
    const lines = perAgent.map((x) => `${x.name}: ${x.hosts.slice(0, 8).join(", ")}${x.hosts.length > 8 ? ` ${t("drawer.actions.allowAllMore", { n: x.hosts.length - 8 })}` : ""}`);
    const who = perAgent.length === 1 ? t("drawer.actions.allowAllWhoOne", { name: perAgent[0].name }) : t("drawer.actions.allowAllWhoMany", { n: perAgent.length });
    if (!window.confirm(t(total === 1 ? "drawer.actions.allowAllConfirm.one" : "drawer.actions.allowAllConfirm.other", { n: total, who, lines: lines.join("\n") }))) return;
    setBusy(true);
    for (const x of perAgent) officeActions.answerApproval(x.id, "all", "allow");
    window.setTimeout(() => setBusy(false), 15_000);
  };
  return (
    <li className="flex justify-end">
      <button className="btn px-2 text-[12px] disabled:opacity-50" disabled={busy} onClick={allow}>
        {perAgent.length > 1 ? t("drawer.actions.allowAllAgents", { n: perAgent.length }) : t("drawer.actions.allowAll")}
      </button>
    </li>
  );
}

function Row({ text, color, onOpen }: { text: string; color?: string; onOpen: () => void }) {
  return (
    <li className="flex items-center gap-2 border-[3px] border-line bg-paper px-2.5 py-1.5">
      {color && <Dot color={color} size={8} />}
      <span className="flex-1">{text}</span>
      <button className="btn px-2 text-[12px]" onClick={onOpen}>
        {t("drawer.actions.open")}
      </button>
    </li>
  );
}

function Item({ item, from, now }: { item: ActionItem; from?: { id: string; name: string; color: string }; now: number }) {
  const [note, setNote] = useState("");
  const [expanded, setExpanded] = useState(false);
  const long = item.details.split("\n").length > 6 || item.details.length > 400;
  return (
    <li className={`border-[3px] border-line bg-paper px-3 py-2 shadow-[0_3px_0_rgba(36,26,46,0.35)] ${item.waiting ? "outline outline-[3px] outline-orange" : ""}`}>
      <div className="flex items-start gap-2">
        <b className="flex-1 text-[15px]">{item.title}</b>
        {item.waiting && <span className="chip shrink-0 text-[11px]" style={{ background: "#fff1d6" }}>{t("drawer.actions.waiting")}</span>}
      </div>
      <div className="mb-1 flex items-center gap-1.5 text-[12px] text-muted">
        {from && <Dot color={from.color} size={8} />}
        <button className="underline" onClick={() => from && ui.openAgent(from.id, "messages")}>
          {from?.name ?? item.fromId}
        </button>
        {item.taskId && <span>· {item.taskId}</span>}
        <span>· {t("drawer.ago", { time: ago(item.at, now) })}</span>
      </div>
      {item.details && (
        <div className={`whitespace-pre-wrap text-[13px] ${long && !expanded ? "line-clamp-6" : ""}`}>{item.details}</div>
      )}
      {long && (
        <button className="text-[12px] underline" onClick={() => setExpanded(!expanded)}>
          {expanded ? t("drawer.actions.showLess") : t("drawer.actions.showAll")}
        </button>
      )}
      <div className="mt-2 flex items-center gap-2">
        <input
          className="field min-w-0 flex-1 text-[13px]"
          value={note}
          placeholder={t("drawer.actions.notePlaceholder")}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && officeActions.resolveActionItem(item.id, "done", note)}
        />
        <button className="btn px-2 text-[12px]" onClick={() => officeActions.resolveActionItem(item.id, "done", note)}>
          {t("drawer.actions.done")}
        </button>
        <button className="btn px-2 text-[12px]" onClick={() => officeActions.resolveActionItem(item.id, "dismissed", note)}>
          {t("drawer.actions.dismiss")}
        </button>
      </div>
    </li>
  );
}
