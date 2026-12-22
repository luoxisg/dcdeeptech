import { store } from "../../application/store.mjs";
import {
  readInputdemoSnapshot,
  summarizeInputdemo,
  inputdemoUrl,
} from "../../adapters/inputdemo-bridge.mjs";
import { html, mount as mountHTML } from "../html.mjs";
import { t, s } from "../i18n.mjs";
import {
  pageTitle,
  taskProgress,
  formalAcceptance,
  weeklyFocus,
  taskCard,
} from "../components.mjs";
export function render() {
  const state = store.getState(),
    progress = taskProgress(state.project.tasks),
    next = state.project.tasks.find((task) => task.status !== "已完成");
  return html`${pageTitle(s("一家人的记忆，一起守护。", "Our family memories, in caring hands."), s("慢慢来，一次做好一件事。", "One small step at a time."))}
    <section class="hero-panel">
      <img src="./assets/heritage-tree.svg" alt="" width="500" height="260" />
      <h2>${t("progress")}</h2>
      <strong class="progress-number"
        >${progress.percent === null ? "—" : progress.percent + "%"}</strong
      >
      <p>
        ${progress.done} / ${progress.total}
        ${s("项任务记录为已完成", "actions recorded complete")}
      </p>
      <progress
        max="100"
        value="${progress.percent ?? 0}"
        aria-label="${t("progress")}"
      ></progress>
    </section>
    ${formalAcceptance()}
    <section class="panel interview-entry">
      <h2>${t("interview")}</h2>
      <p>
        ${s("WU-05 长辈访谈：先体验温和提示、原话保留与待核实草稿。", "WU-05 elder interviews: try gentle prompts, original wording and an unverified draft.")}
      </p>
      <button class="btn btn-primary full" data-cmd="voice-open">
        ${s("口述访谈 · 真实录音", "Oral history · real recording")}
      </button>
      <details>
        <summary>${s("其他访谈方式", "Other interview options")}</summary>
        <button class="btn full" data-cmd="navigate" data-view="interview">
          ${s("脚本演示（非录音）", "Scripted sample (no recording)")}
        </button>
      </details>
    </section>
    <section class="panel stack" data-inputdemo-overview>
      <h2>${s("WU-06 老照片与实物采集工作台", "WU-06 Photo & Artifact Studio")}</h2>
      <p data-inputdemo-summary>
        ${s("正在检测本浏览器中的老照片工作台（inputdemo）数据…", "Checking local browser Photo Studio (inputdemo) archive…")}
      </p>
      <div class="handover-secondary">
        <a
          class="btn btn-primary"
          href="${inputdemoUrl({ lang: state.language })}"
        >
          ${s("打开老照片工作台 ↗", "Open Photo Studio ↗")}
        </a>
        <button class="btn" data-cmd="navigate" data-view="facts">
          ${s("同步照片事实到核验", "Sync photo facts")}
        </button>
      </div>
    </section>
    ${weeklyFocus()}
    <section class="panel">
      <h2>${s("下一步，一起做好", "One action to do next")}</h2>
      ${next ? taskCard(next) : html`<p>${s("现有任务已记录完成，请核对交付与验收凭据。", "Existing actions are recorded complete. Review evidence and acceptance records.")}</p>`}
    </section>
    <div class="card-grid">
      ${["dashboard", "people", "security", "history"].map((view) => html`<button class="btn panel" data-cmd="navigate" data-view="${view}">${t(view)}</button>`)}
    </div>`;
}
export function mount() {
  const el = document.querySelector("[data-inputdemo-summary]");
  if (!el) return;
  void readInputdemoSnapshot().then((snap) => {
    const target = document.querySelector("[data-inputdemo-summary]");
    if (!target) return;
    const sum = summarizeInputdemo(snap);
    mountHTML(
      target,
      sum.exists
        ? html`${s(
            `已联通本浏览器老照片工作台：共 ${sum.totalPhotos} 张照片（已核实 ${sum.confirmed} · 待核实 ${sum.unverified} · 有冲突 ${sum.conflict} · 已封存 ${sum.sealed}），规范人物 ${sum.peopleCount} 位。`,
            `Connected to local Photo Studio: ${sum.totalPhotos} photos (${sum.confirmed} verified · ${sum.unverified} unverified · ${sum.conflict} conflict · ${sum.sealed} sealed), ${sum.peopleCount} people.`,
          )}`
        : html`${s(
            "本浏览器尚未打开老照片工作台。点击进入即可标注正反面、人脸打点、核验状态与口述原声，随后可一键同步回本计划。",
            "Photo Studio has not been opened in this browser yet. Open it to annotate front/back photos, pins, verification and oral audio, then sync back here.",
          )}`,
    );
  });
}
