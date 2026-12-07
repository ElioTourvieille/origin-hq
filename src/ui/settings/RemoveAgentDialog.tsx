import { useEffect, useState } from "react";
import { t } from "../../i18n";
import type { AgentConfig } from "../../data/types";
import { officeActions, useOffice } from "../../store/office";

/** Confirms removing an agent and lets you choose what to delete with it. */
export function RemoveAgentDialog({ agent, onClose }: { agent: AgentConfig; onClose: () => void }) {
  const info = useOffice((s) => s.workspaceInfo[agent.id]);
  const [asked, setAsked] = useState(false);
  const [deleteSandbox, setDeleteSandbox] = useState(true);
  const [deleteFolder, setDeleteFolder] = useState(false);

  useEffect(() => {
    // Drop any stale answer, then ask the server for the folder's current state.
    useOffice.setState((s) => {
      const next = { ...s.workspaceInfo };
      delete next[agent.id];
      return { workspaceInfo: next };
    });
    officeActions.inspectWorkspace(agent.id);
    setAsked(true);
  }, [agent.id]);

  const loading = asked && !info;
  const atRisk = info ? info.changedFiles + info.unpushedCommits > 0 : false;
  const remove = () => {
    officeActions.removeAgent(agent.id, { deleteSandbox, deleteFolder: deleteFolder && !!info?.managed });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(36,26,46,0.55)] p-4" role="dialog" aria-modal="true" aria-label={t("settings.remove.dialog", { name: agent.name })}>
      <div className="panel w-[min(560px,100%)] p-4">
        <h3 className="mb-1 text-[20px] font-bold">{t("settings.remove.title", { name: agent.name })}</h3>
        <p className="mb-3 text-[13px] text-muted">{t("settings.remove.note")}</p>

        {loading && <p className="blink mb-3 font-term text-[18px]">{t("settings.remove.checking", { name: agent.name })}</p>}

        {info && (
          <div className="mb-3 flex flex-col gap-2.5">
            <label className={`flex items-start gap-2 border-2 border-line bg-paper p-2 ${info.sandboxExists ? "" : "opacity-60"}`}>
              <input type="checkbox" className="mt-1" checked={deleteSandbox && info.sandboxExists} disabled={!info.sandboxExists} onChange={(e) => setDeleteSandbox(e.target.checked)} />
              <span className="min-w-0">
                <b className="text-[15px]">{t("settings.remove.deleteSandbox", { name: agent.name })}</b>
                <span className="block font-term text-[16px] text-muted">{info.sandboxExists ? `sbx rm ${info.sandboxName}` : t("settings.remove.noSandbox")}</span>
                <span className="block text-[12px] text-muted">{t("settings.remove.sandboxSafe")}</span>
              </span>
            </label>

            <label className={`flex items-start gap-2 border-2 p-2 ${atRisk && deleteFolder ? "border-red bg-danger-soft" : "border-line bg-paper"} ${info.managed && info.exists ? "" : "opacity-60"}`}>
              <input type="checkbox" className="mt-1" checked={deleteFolder} disabled={!info.managed || !info.exists} onChange={(e) => setDeleteFolder(e.target.checked)} />
              <span className="min-w-0">
                <b className="text-[15px]">{t("settings.remove.deleteFolder", { name: agent.name })}</b>
                <span className="block truncate font-term text-[16px] text-muted" title={info.path}>{info.path}</span>
                {!info.managed && <span className="block text-[12px] text-muted">{t("settings.remove.notManaged")}</span>}
                {info.managed && !info.exists && <span className="block text-[12px] text-muted">{t("settings.remove.folderMissing")}</span>}
                {info.managed && info.exists && (
                  <span className={`block text-[12px] ${atRisk ? "font-semibold text-red" : "text-muted"}`}>
                    {atRisk
                      ? t("settings.remove.atRisk", {
                          list: [
                            info.unpushedCommits ? t(info.unpushedCommits > 1 ? "settings.remove.unpushed.other" : "settings.remove.unpushed.one", { n: info.unpushedCommits }) : "",
                            info.changedFiles ? t(info.changedFiles > 1 ? "settings.remove.changed.other" : "settings.remove.changed.one", { n: info.changedFiles }) : "",
                          ]
                            .filter(Boolean)
                            .join(" · "),
                        })
                      : t("settings.remove.clean")}
                  </span>
                )}
              </span>
            </label>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onClose}>
            {t("settings.remove.cancel")}
          </button>
          <button className="btn text-red" disabled={loading} onClick={remove}>
            {t("settings.remove.confirm", { name: agent.name })}
          </button>
        </div>
      </div>
    </div>
  );
}
