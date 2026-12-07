import { t } from "../../i18n";
import type { DeployTool, ReviewTool } from "../../data/types";
import { deployToolLabel, officeActions, reviewToolLabel, useOffice } from "../../store/office";
import { Field, SectionTitle } from "../kit";
import { CommitInput, Toggle } from "./controls";

const REVIEW_HINT: Record<ReviewTool, string> = {
  coderabbit: t("settings.workflow.hint.coderabbit"),
  greptile: t("settings.workflow.hint.greptile"),
  copilot: t("settings.workflow.hint.copilot"),
  human: t("settings.workflow.hint.human"),
  custom: t("settings.workflow.hint.custom"),
};

export function WorkflowSettings() {
  const wf = useOffice((s) => s.snap?.config.workflow);
  // Deploy isn't built in real HQ yet (only the demo shows environments), so it's shown as coming soon.
  const live = useOffice((s) => s.live);
  if (!wf) return null;
  const stage = (name: string, on: boolean, detail: string) => (
    <span className={`border-[3px] border-line px-2 py-0.5 ${on ? "bg-paper" : "bg-cream-2 text-muted line-through"}`}>
      <b>{name}</b> <span className="text-[12px]">{detail}</span>
    </span>
  );

  return (
    <div className="flex flex-col gap-6">
      <section>
        <SectionTitle>{t("settings.workflow.pipeline")}</SectionTitle>
        <div className="flex flex-wrap items-center gap-2 text-[14px]">
          {stage(t("settings.workflow.stageBuild"), true, t("settings.workflow.stageBuildDetail"))}
          <span>→</span>
          {stage(t("settings.workflow.stageReview"), wf.review.enabled, reviewToolLabel[wf.review.tool])}
          <span>→</span>
          {stage(t("settings.workflow.stageMerge"), true, wf.merge.by === "lead" ? t("settings.workflow.byLead") : t("settings.workflow.byYou"))}
          <span>→</span>
          {live ? (
            <span className="border-[3px] border-dashed border-line bg-cream-2 px-2 py-0.5 text-muted">
              <b>{t("settings.workflow.stageDeploy")}</b> <span className="text-[12px]">{t("settings.workflow.soonLower")}</span>
            </span>
          ) : (
            stage(t("settings.workflow.stageDeploy"), wf.deploy.enabled, deployToolLabel[wf.deploy.tool])
          )}
        </div>
        <p className="mt-2 text-[13px] text-muted">{t("settings.workflow.pipelineNote")}</p>
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <div className="mb-3 flex items-center justify-between">
          <SectionTitle>{t("settings.workflow.stageReview")}</SectionTitle>
          <Toggle checked={wf.review.enabled} onChange={(v) => officeActions.updateWorkflow({ review: { enabled: v } })} label={wf.review.enabled ? t("settings.workflow.on") : t("settings.workflow.off")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("settings.workflow.tool")} hint={REVIEW_HINT[wf.review.tool]}>
            <select
              className="field"
              disabled={!wf.review.enabled}
              value={wf.review.tool}
              onChange={(e) => officeActions.updateWorkflow({ review: { tool: e.target.value as ReviewTool } })}
            >
              {(Object.keys(reviewToolLabel) as ReviewTool[]).map((tool) => (
                <option key={tool} value={tool}>
                  {reviewToolLabel[tool]}
                </option>
              ))}
            </select>
          </Field>
          {wf.review.tool === "custom" && (
            <Field label={t("settings.workflow.command")} hint={t("settings.workflow.reviewCommandHint")}>
              <CommitInput className="field font-term text-[17px]" value={wf.review.command} placeholder={"pnpm lint && pnpm test"} onCommit={(v) => officeActions.updateWorkflow({ review: { command: v } })} />
            </Field>
          )}
        </div>
        <p className="mt-2 text-[12px] text-muted">{t("settings.workflow.reviewNote")}</p>
      </section>

      <section className="border-[3px] border-line bg-paper p-3">
        <SectionTitle>{t("settings.workflow.stageMerge")}</SectionTitle>
        <div className="flex gap-2" role="radiogroup" aria-label={t("settings.workflow.whoMerges")}>
          {(["human", "lead"] as const).map((by) => (
            <button key={by} className="btn text-[14px]" role="radio" aria-checked={wf.merge.by === by} aria-pressed={wf.merge.by === by} onClick={() => officeActions.updateWorkflow({ merge: { by } })}>
              {by === "human" ? t("settings.workflow.mergeHuman") : t("settings.workflow.mergeLead")}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted">{t("settings.workflow.mergeNote")}</p>
      </section>

      {live ? (
        <section className="border-[3px] border-dashed border-line bg-cream-2 p-3">
          <div className="mb-1 flex items-center justify-between">
            <SectionTitle>{t("settings.workflow.stageDeploy")}</SectionTitle>
            <span className="chip text-[12px]">{t("settings.workflow.soon")}</span>
          </div>
          <p className="m-0 text-[13px] text-muted">
            {t("settings.workflow.deployLive")}
          </p>
        </section>
      ) : (
      <section className="border-[3px] border-line bg-paper p-3">
        <div className="mb-3 flex items-center justify-between">
          <SectionTitle>{t("settings.workflow.stageDeploy")}</SectionTitle>
          <Toggle checked={wf.deploy.enabled} onChange={(v) => officeActions.updateWorkflow({ deploy: { enabled: v } })} label={wf.deploy.enabled ? t("settings.workflow.on") : t("settings.workflow.off")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("settings.workflow.tool")}>
            <select
              className="field"
              disabled={!wf.deploy.enabled}
              value={wf.deploy.tool}
              onChange={(e) => officeActions.updateWorkflow({ deploy: { tool: e.target.value as DeployTool } })}
            >
              {(Object.keys(deployToolLabel) as DeployTool[]).map((tool) => (
                <option key={tool} value={tool}>
                  {deployToolLabel[tool]}
                </option>
              ))}
            </select>
          </Field>
          {wf.deploy.tool === "custom" && (
            <Field label={t("settings.workflow.command")}>
              <CommitInput className="field font-term text-[17px]" value={wf.deploy.command} placeholder={"./scripts/deploy.sh"} onCommit={(v) => officeActions.updateWorkflow({ deploy: { command: v } })} />
            </Field>
          )}
          <div className="col-span-2">
            <Toggle
              checked={wf.deploy.perAgentEnvironments}
              onChange={(v) => officeActions.updateWorkflow({ deploy: { perAgentEnvironments: v } })}
              label={t("settings.workflow.perAgentEnv")}
            />
          </div>
        </div>
        <p className="mt-2 text-[12px] text-muted">{t("settings.workflow.deployNote")}</p>
      </section>
      )}
    </div>
  );
}
