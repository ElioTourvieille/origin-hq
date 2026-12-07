import { motion, useReducedMotion } from "framer-motion";
import { t } from "../../i18n";
import { ui, useUi, type SettingsTab } from "../../store/ui";
import { BoardsSettings } from "./BoardsSettings";
import { ProjectSettings } from "./ProjectSettings";
import { SandboxSettingsTab } from "./SandboxSettings";
import { SkillsSettings } from "./SkillsSettings";
import { StackSettings } from "./StackSettings";
import { McpSettings } from "./McpSettings";
import { TeamSettings } from "./TeamSettings";
import { WorkflowSettings } from "./WorkflowSettings";

const TABS: { id: SettingsTab; label: string; hint: string }[] = [
  { id: "team", label: t("settings.tab.team"), hint: t("settings.tab.teamHint") },
  { id: "workflow", label: t("settings.tab.workflow"), hint: t("settings.tab.workflowHint") },
  { id: "stack", label: t("settings.tab.stack"), hint: t("settings.tab.stackHint") },
  { id: "skills", label: t("settings.tab.skills"), hint: t("settings.tab.skillsHint") },
  { id: "mcp", label: t("settings.tab.mcp"), hint: t("settings.tab.mcpHint") },
  { id: "sandbox", label: t("settings.tab.sandbox"), hint: t("settings.tab.sandboxHint") },
  { id: "boards", label: t("settings.tab.boards"), hint: t("settings.tab.boardsHint") },
  { id: "project", label: t("settings.tab.project"), hint: t("settings.tab.projectHint") },
];

export function SettingsModal() {
  const settings = useUi((s) => s.settings);
  const reduce = useReducedMotion();
  if (!settings) return null;

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-[rgba(36,26,46,0.55)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("settings.tab.title")}
      onMouseDown={(e) => e.target === e.currentTarget && ui.closeSettings()}
    >
      <motion.div
        initial={reduce ? false : { y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="panel flex h-[min(760px,calc(100dvh-2rem))] w-[min(1080px,100%)] flex-col"
      >
        <div className="flex items-center gap-3 border-b-[3px] border-line px-4 py-2">
          <h2 className="m-0 flex-1 text-[22px] font-bold">{t("settings.tab.title")}</h2>
          <span className="text-[13px] text-muted">{t("settings.tab.subtitle")}</span>
          <button className="btn px-2.5" aria-label={t("settings.tab.close")} onClick={() => ui.closeSettings()}>
            ✕
          </button>
        </div>
        <div className="flex min-h-0 flex-1">
          <nav className="flex w-[200px] shrink-0 flex-col gap-2 border-r-[3px] border-line bg-cream-2 p-3" aria-label={t("settings.tab.sections")}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                className="btn block px-2.5 py-1 text-left"
                aria-pressed={settings.tab === tab.id}
                onClick={() => ui.openSettings(tab.id, settings.agentId)}
              >
                <div className="text-[16px]">{tab.label}</div>
                <div className="text-[11px] font-normal text-muted">{tab.hint}</div>
              </button>
            ))}
          </nav>
          <div className="scroll-thin min-w-0 flex-1 overflow-y-auto p-5">
            {settings.tab === "team" && <TeamSettings />}
            {settings.tab === "workflow" && <WorkflowSettings />}
            {settings.tab === "stack" && <StackSettings />}
            {settings.tab === "skills" && <SkillsSettings />}
            {settings.tab === "mcp" && <McpSettings />}
            {settings.tab === "sandbox" && <SandboxSettingsTab initialAgentId={settings.agentId} />}
            {settings.tab === "boards" && <BoardsSettings />}
            {settings.tab === "project" && <ProjectSettings />}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
