import { useState } from "react";
import { t } from "../../i18n";
import type { BoardStatus } from "../../data/types";
import { officeActions, useOffice } from "../../store/office";
import { SectionTitle } from "../kit";
import { CommitInput } from "./controls";

export function BoardsSettings() {
  const snap = useOffice((s) => s.snap);
  const [title, setTitle] = useState("");
  if (!snap) return null;
  const boards = [...snap.boards].sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col gap-5">
      <section>
        <SectionTitle>{t("settings.boards.title", { n: boards.length })}</SectionTitle>
        <p className="mb-3 text-[14px] text-muted">
          {t("settings.boards.intro")}
        </p>
        <div className="flex flex-col gap-2">
          {boards.map((b) => {
            const tasks = snap.tasks.filter((task) => task.boardId === b.id);
            const done = tasks.filter((task) => task.status === "done").length;
            return (
              <div key={b.id} className="grid grid-cols-[60px_1fr_140px_120px] items-center gap-2.5 border-[3px] border-line bg-paper px-2.5 py-2">
                <span className="font-term text-[19px] text-muted">{b.id}</span>
                <CommitInput className="field" value={b.title} onCommit={(v) => v.trim() && officeActions.updateBoard(b.id, { title: v.trim() })} />
                <select className="field" value={b.status} onChange={(e) => officeActions.updateBoard(b.id, { status: e.target.value as BoardStatus })} aria-label={t("settings.boards.statusLabel", { title: b.title })}>
                  <option value="active">{t("settings.boards.active")}</option>
                  <option value="planned">{t("settings.boards.planned")}</option>
                  <option value="done">{t("settings.boards.done")}</option>
                </select>
                <span className="text-right font-term text-[17px] text-muted">
                  {t("settings.boards.progress", { done, total: tasks.length })}
                </span>
              </div>
            );
          })}
        </div>
      </section>
      <form
        className="flex items-end gap-2 border-[3px] border-dashed border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          officeActions.createBoard(title);
          setTitle("");
        }}
      >
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-[14px] font-semibold">{t("settings.boards.newBoard")}</span>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("settings.boards.newPlaceholder")} />
        </label>
        <button className="btn" type="submit" disabled={!title.trim()}>
          {t("settings.boards.create")}
        </button>
      </form>
    </div>
  );
}
