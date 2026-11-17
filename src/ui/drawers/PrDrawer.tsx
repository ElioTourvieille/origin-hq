import type { PullRequest } from "../../data/types";
import { t } from "../../i18n";
import { reviewToolLabel, useOffice } from "../../store/office";
import { ui } from "../../store/ui";
import { ago, Dot, ReviewChip, SectionTitle, useNow } from "../kit";
import { DrawerHeader } from "./Drawer";

export function PrDrawer() {
  const snap = useOffice((s) => s.snap);
  const now = useNow(5000);
  if (!snap) return null;
  const wf = snap.config.workflow;
  const open = snap.pullRequests.filter((p) => !p.merged && !p.closed).sort((a, b) => b.number - a.number);
  const merged = snap.pullRequests.filter((p) => p.merged).sort((a, b) => b.number - a.number).slice(0, 15);

  const Row = ({ pr }: { pr: PullRequest }) => {
    const author = snap.config.team.find((a) => a.id === pr.authorId);
    return (
      <li className="grid grid-cols-[52px_1fr_auto] items-center gap-2.5 border-[3px] border-ink bg-white px-2.5 py-1.5 shadow-[0_3px_0_rgba(36,26,46,0.35)]">
        <span className="font-term text-[24px] leading-none">#{pr.number}</span>
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold">{pr.title}</div>
          <div className="flex items-center gap-1.5 text-[12px] text-muted">
            {author && <Dot color={author.color} size={8} />}
            <button className="underline" onClick={() => author && ui.openAgent(author.id)}>
              {author?.name ?? (pr.authorId || "—")}
            </button>
            · {t("drawer.ago", { time: ago(pr.openedAt, now) })}
            {!pr.merged && <> · {t(pr.openComments === 1 ? "drawer.pr.comments.one" : "drawer.pr.comments.other", { n: pr.openComments })}{pr.conflict ? ` · ${t("drawer.pr.conflict")}` : ""}</>}
          </div>
          {pr.reviewNote && !pr.merged && <div className="text-[12px] text-[#a35d00]">{pr.reviewNote}</div>}
        </div>
        <div className="flex flex-col items-end gap-1">
          <ReviewChip review={pr.review} merged={pr.merged} />
          {pr.url ? (
            <a className="btn px-1.5 text-[11px]" href={pr.url} target="_blank" rel="noreferrer">
              {t("drawer.pr.openGithubExternal")}
            </a>
          ) : (
            <button className="btn px-1.5 text-[11px]" disabled title={t("drawer.pr.demoNoLink")}>
              {t("drawer.pr.openGithub")}
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      <DrawerHeader>
        <b className="text-[18px]">{t("drawer.pr.title")}</b>
        <span className="truncate text-[14px] text-muted">
          {t("drawer.pr.summary", { review: wf.review.enabled ? reviewToolLabel[wf.review.tool] : t("drawer.pr.reviewOff"), by: wf.merge.by === "lead" ? t("drawer.pr.mergeLead") : t("drawer.pr.mergeYou") })}
        </span>
      </DrawerHeader>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3">
        <SectionTitle>{t("drawer.pr.open", { n: open.length })}</SectionTitle>
        {open.length === 0 && <p className="mb-4 text-[15px] text-muted">{t("drawer.pr.noOpen")}</p>}
        <ul className="mb-5 flex flex-col gap-2">
          {open.map((pr) => (
            <Row key={pr.number} pr={pr} />
          ))}
        </ul>
        <SectionTitle>{t("drawer.pr.merged")}</SectionTitle>
        <ul className="flex flex-col gap-2">
          {merged.map((pr) => (
            <Row key={pr.number} pr={pr} />
          ))}
        </ul>
      </div>
    </>
  );
}
