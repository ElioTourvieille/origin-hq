import { t } from "../../i18n";
import type { SimSpeed } from "../../data/source";
import { officeActions, selectAttention, useOffice } from "../../store/office";
import { ui, useUi } from "../../store/ui";

const SPEEDS: SimSpeed[] = [1, 2, 4];

function Logo() {
  return <img src="/logo-icon.png" alt="" className="h-[30px] w-[30px] shrink-0 object-contain" />;
}

export function TopBar() {
  const snap = useOffice((s) => s.snap);
  const speed = useOffice((s) => s.speed);
  const hasDev = useOffice((s) => s.presets !== null);
  const planBoardId = useUi((s) => s.planBoardId);
  const drawerKind = useUi((s) => s.drawer?.kind ?? null);
  // Top-bar buttons toggle their drawer, so a second click closes it.
  const toggle = (kind: "actions" | "boards" | "prs" | "terminal", open: () => void) => (drawerKind === kind ? ui.closeDrawer() : open());
  const attention = selectAttention(snap).total;
  const debugOpen = useUi((s) => s.debugOpen);
  const live = useOffice((s) => s.live);
  if (!snap) return null;
  const setupIssues = snap.setup.checks.filter((c) => c.status !== "ok").length;
  const stopped = snap.agents.filter((a) => a.session.state === "stopped" || a.session.state === "failed");

  // Live: count real running sessions. Mock: every agent counts as running.
  const runningIds = new Set(snap.agents.filter((a) => a.session.state === "running").map((a) => a.agentId));
  const sandboxes = snap.config.team.filter((a) => a.mode === "sandbox" && runningIds.has(a.id)).length;
  const local = snap.config.team.filter((a) => a.mode === "local" && runningIds.has(a.id)).length;
  const boards = [...snap.boards].sort((a, b) => a.order - b.order);
  const active = boards.filter((b) => b.status === "active");
  const openPrs = snap.pullRequests.filter((p) => !p.merged && !p.closed).length;

  return (
    <header className="panel fixed left-4 right-4 top-[10px] z-10 flex h-[50px] items-center gap-3 px-3 xl:gap-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo />
        <b className="whitespace-nowrap text-[22px] font-bold tracking-[0.02em]">Origin HQ</b>
        {!live && (
          <span className="chip shrink-0 text-[12px]" style={{ ["--c" as string]: "#ffec27" }} title={t("topbar.demoHint")}>
            {t("topbar.demo")}
          </span>
        )}
        <span className="truncate text-[16px] text-muted">
          — <em className="font-semibold not-italic text-ink">{snap.config.project.name}</em>{" "}
          <span className="font-term text-[17px]">{snap.config.project.repo}</span>
        </span>
      </div>
      <div className="flex-1" />

      {/* Below 1280px the view controls step aside so the actions stay reachable; zoom keeps wheel and +/-. */}
      <label className="hidden items-center gap-2 text-[14px] xl:flex">
        <span className="hidden whitespace-nowrap text-muted 2xl:inline">{t("topbar.planWall")}</span>
        <select
          className="field w-[190px] py-0 text-[14px]"
          value={planBoardId ?? ""}
          onChange={(e) => ui.showBoardOnWall(e.target.value || null)}
          aria-label={t("topbar.planWallLabel")}
        >
          <option value="">{t("topbar.firstActive", { title: active[0]?.title ?? t("topbar.none") })}</option>
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title} · {t(`topbar.board.${b.status}`)}
            </option>
          ))}
        </select>
      </label>

      {hasDev && (
        <div className="hidden items-center gap-1.5 xl:flex" role="group" aria-label={t("topbar.speed")}>
          {SPEEDS.map((s) => (
            <button key={s} className="btn px-2 text-[14px]" aria-pressed={speed === s} onClick={() => officeActions.setSpeed(s)}>
              {s}x
            </button>
          ))}
        </div>
      )}

      <div className="hidden gap-1.5 lg:flex">
        <button className="btn w-8 px-0 text-[18px] leading-none" aria-label={t("topbar.zoomOut")} onClick={() => ui.zoom(-1)}>
          −
        </button>
        <button className="btn w-8 px-0 text-[18px] leading-none" aria-label={t("topbar.zoomIn")} onClick={() => ui.zoom(1)}>
          +
        </button>
      </div>

      <div
        className="hidden items-center gap-2 whitespace-nowrap border-[3px] border-line bg-navy px-2.5 py-0.5 text-[15px] text-snow lg:flex"
        title={t("topbar.sandboxHint")}
      >
        <span>
          {t("topbar.sandbox")} · <b>{sandboxes}</b> {t("topbar.running")}
          {local ? ` · ${t("topbar.localCount", { n: local })}` : ""}
        </span>
        <i className="led" style={runningIds.size ? undefined : { background: "#83769c", animation: "none" }} />
      </div>

      {live && stopped.length > 0 && (
        <button className="btn text-[14px]" onClick={() => stopped.forEach((a) => officeActions.startAgent(a.agentId))}>
          {stopped.length === snap.agents.length ? t("topbar.startTeam") : t("topbar.startStopped", { n: stopped.length })}
        </button>
      )}
      {live && (
        <button className="btn text-[14px]" onClick={() => ui.openSetup()} title={t("topbar.setupHint")}>
          {t("topbar.setup")}
          {setupIssues ? ` · ${setupIssues}` : " ✓"}
        </button>
      )}
      <div className="flex gap-1.5">
        <button
          className={`btn text-[14px] ${attention ? "bg-yellow" : ""}`}
          aria-pressed={drawerKind === "actions"}
          onClick={() => toggle("actions", ui.openActions)}
          title={t("topbar.actionsHint")}
        >
          {t("topbar.actions")}
          {attention ? ` · ${attention}` : ""}
        </button>
        <button className="btn text-[14px]" aria-pressed={drawerKind === "boards"} onClick={() => toggle("boards", () => ui.openBoards(planBoardId ?? undefined))}>
          {t("topbar.boards")}
        </button>
        <button className="btn whitespace-nowrap text-[14px]" aria-pressed={drawerKind === "prs"} onClick={() => toggle("prs", ui.openPrs)}>
          {t("topbar.prs")}
          {openPrs ? ` · ${openPrs}` : ""}
        </button>
        <button
          className="btn text-[14px]"
          aria-pressed={drawerKind === "terminal"}
          onClick={() => toggle("terminal", ui.openTerminal)}
          title={t("topbar.terminalHint")}
        >
          {t("topbar.terminal")}
        </button>
      </div>
      <button className="btn text-[14px]" onClick={() => ui.openSettings("team")}>
        {t("topbar.settings")}
      </button>
      <button className="btn hidden text-[14px] xl:block" aria-pressed={debugOpen} onClick={() => ui.toggleDebug()} title={t("topbar.debugHint")}>
        {t("topbar.debug")}
      </button>
    </header>
  );
}
