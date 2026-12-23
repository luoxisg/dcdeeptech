import {userMessage} from "../../application/messages.mjs";
import { taskCode } from "../../domain/workspace.mjs";
import { workspaceId } from "../../domain/workspace.mjs";
import { store } from "../../application/store.mjs";
import { commands } from "../../application/command-bus.mjs";
import {
  currentHandoverRole,
  handoverSnapshot,
  installHandoverCommands,
  subscribeHandover,
} from "../../application/handover.mjs";
import {
  summarizeHandoverReadiness,
  handoverBoundary,
  handoverMappings,
} from "../../domain/exports.mjs";
import {
  createZipBlob,
  finalizeHandoverFiles,
  downloadBlob,
} from "../../adapters/zip-writer.mjs";
import {
  readInputdemoSnapshot,
  summarizeInputdemo,
  inputdemoUrl,
} from "../../adapters/inputdemo-bridge.mjs";
import { html, mount as mountHTML, disabled } from "../html.mjs";
import { t, s, money } from "../i18n.mjs";
import { pageTitle } from "../components.mjs";
let phase = "idle",
  unsubscribe = null;
const statusKeys = {
  packing: "handoverPacking",
  requested: "handoverRequested",
  "audit-failed": "handoverAuditFailed",
  error: "handoverError",
};
function status(next) {
  phase = next;
  update();
  if (next !== "packing")
    store.update({ message: t(statusKeys[next] || "handoverError") });
}
function cards() {
  const state = handoverSnapshot(workspaceId),
    role = currentHandoverRole(),
    r = summarizeHandoverReadiness(state, role),
    restricted = role === "vendor" || role === "elder";
  return html`<div class="handover-grid">
      ${!restricted ? html`<button class="btn handover-metric" data-cmd="navigate" data-view="people"><span>${t("handoverPeople")}</span><strong>${state.peopleReady === false ? t("loading") : r.people}</strong><small>${t("handoverAliases")}: ${r.aliases}</small></button><button class="btn handover-metric" data-cmd="navigate" data-view="facts"><span>${t("handoverFacts")}</span><strong>${r.facts}</strong><small>${t("handoverPending")}: ${r.pendingFacts} · ${t("handoverSealed")}: ${r.sealed}</small></button>` : ""}
      ${role !== "vendor" ? html`<button class="btn handover-metric" data-cmd="voice-open"><span>${t("handoverOral")}</span><strong>${r.oralDrafts}</strong></button>` : ""}
      ${role !== "elder" ? html`<button class="btn handover-metric" data-cmd="navigate" data-view="digitization"><span>${t("handoverBudget")}</span><strong>${money(r.budgetCents)}</strong><small>${t("handoverItems")}: ${r.digitizationItems}</small></button>` : ""}
    </div>
    <p>
      ${t("handoverProgress")}:
      ${r.completionPercent === null ? t("handoverNoTasks") : r.completionPercent + "%"}
      (${r.completedTasks}/${r.taskCount})
    </p>`;
}
export function render() {
  const state = store.getState(),
    role = currentHandoverRole(),
    restricted = role === "vendor",
    elder = role === "elder";
  const mappings = restricted
    ? handoverMappings.filter((m) =>
        [
          "digitization_inventory.json",
          "audit_and_tasks.json",
          "manifest.json",
        ].includes(m[0]),
      )
    : elder
      ? handoverMappings.filter((m) =>
          ["oral_histories/", "manifest.json"].includes(m[0]),
        )
      : handoverMappings;
  return html`${pageTitle(t("handover"), t("handoverSubtitle"))}
    <section class="notice handover-boundary">
      <h2>${t("handoverTitle")}</h2>
      <p>${t("handoverScope")}</p>
      <p lang="zh-CN">${handoverBoundary.zh}</p>
      <p lang="en">${handoverBoundary.en}</p>
    </section>
    <section class="panel stack">
      <h2>${t("handoverReadiness")}</h2>
      <div data-handover-readiness>${cards()}</div>
      <p>${t("handoverEstimate")}</p>
      <p>${t("handoverSession")}</p>
    </section>
    ${!restricted && !elder
      ? html`<section class="panel stack" data-handover-inputdemo></section>`
      : ""}
    <section class="panel stack">
      <h2>
        ${t(restricted || elder ? "handoverMappingsRestricted" : "handoverMappings")}
      </h2>
      ${mappings.map(
        ([file, zh, en]) =>
          html`<details>
            <summary><code>${file}</code></summary>
            <p><strong>${t("handoverFuture")}</strong></p>
            <p>${state.language === "en" ? en : zh}</p>
          </details>`,
      )}${restricted || elder ? html`<p>${t("handoverRestricted")}</p>` : ""}
    </section>
    <section class="panel stack">
      <h2>${t("handoverRole")}</h2>
      <p>
        ${t({ owner: "handoverOwner", editor: "handoverEditor", vendor: "handoverVendor", elder: "handoverElder" }[role])}
      </p>
      <p>${t("handoverCompatibility")}</p>
      <p>${t("handoverEmpty")}</p>
      <label class="handover-consent" data-handover-sealed-label hidden
        ><input type="checkbox" data-handover-sealed /><span
          >${t("handoverInclude")}</span
        ></label
      >
      <button
        class="btn btn-primary full"
        data-cmd="handover-export"
        data-format="zip"
        ${disabled(elder)}
      >
        ${t("handoverDownload")}
      </button>
      <div class="handover-secondary">
        <button
          class="btn"
          data-cmd="handover-export"
          data-format="json"
          ${disabled(elder)}
        >
          ${t("handoverJSON")}</button
        ><button class="btn" data-cmd="handover-export" data-format="md">
          ${t(elder ? "handoverOwnMD" : "handoverMD")}
        </button>
      </div>
      <p data-handover-status role="status" aria-live="polite"></p>
      <p>${t("handoverSingle")}</p>
      <p>${t("handoverPrivacy")}</p>
    </section>`;
}
function refreshInputdemoPanel() {
  const host = document.querySelector("[data-handover-inputdemo]");
  if (!host) return;
  void readInputdemoSnapshot().then((snap) => {
    const target = document.querySelector("[data-handover-inputdemo]");
    if (!target) return;
    const state = store.getState(),
      sum = summarizeInputdemo(snap);
    mountHTML(
      target,
      html`<h2>${s("老照片工作台（inputdemo）联动交付", "Photo Studio (inputdemo) Companion Bundle")}</h2>
        <p>
          ${sum.exists
            ? s(
                `同浏览器相册当前有 ${sum.totalPhotos} 张照片（已核实 ${sum.confirmed} · 待核实 ${sum.unverified} · 有冲突 ${sum.conflict} · 已封存 ${sum.sealed} · 口述原声 ${sum.withAudio}），与本计划共享 NFKC SHA-256 人物编号与 photo:<id> 证据引用。`,
                `Same-browser Photo Studio holds ${sum.totalPhotos} photos (${sum.confirmed} verified · ${sum.unverified} unverified · ${sum.conflict} conflict · ${sum.sealed} sealed · ${sum.withAudio} audio clips), sharing NFKC SHA-256 person IDs and photo:<id> references.`,
              )
            : s(
                "本计划导出治理与任务交付包；原始照片二进制、人脸打点与本地 RAG 切片在老照片工作台（inputdemo）导出，两者通过同一套人物 ID 与证据编号衔接。",
                "DFplan exports stewardship, tasks and oral drafts; binary photo originals, pins and local RAG chunks are exported from Photo Studio (inputdemo) with shared person IDs and evidence refs.",
              )}
        </p>
        <div class="handover-secondary">
          ${sum.assertions.length
            ? html`<button class="btn" type="button" data-handover-sync-photos>
                ${s("先同步照片事实到采集任务", "Sync photo facts to the capture task first")}
              </button>`
            : ""}
          <a class="btn" href="${inputdemoUrl({ lang: state.language })}">
            ${s("前往老照片工作台导出原图 ZIP / RAG ↗", "Open Photo Studio for photo ZIP / RAG ↗")}
          </a>
        </div>`,
    );
    target
      .querySelector("[data-handover-sync-photos]")
      ?.addEventListener("click", () => {
        void commands
          .run("sync-inputdemo-facts", {
            taskId: taskCode(6),
            items: sum.assertions,
          })
          .then(() => update())
          .catch((err) => store.update({ error: userMessage(err) }));
      });
  });
}
export function update() {
  const root = document.querySelector("[data-handover-readiness]");
  if (!root) return;
  mountHTML(root, cards());
  const role = currentHandoverRole(),
    r = summarizeHandoverReadiness(
      handoverSnapshot(workspaceId),
      role,
    );
  const label = /** @type {HTMLElement} */ (
    document.querySelector("[data-handover-sealed-label]")
  );
  label.hidden = role !== "owner" || !r.hasSealedContent;
  const check = /** @type {HTMLInputElement} */ (label.querySelector("input"));
  check.disabled = phase === "packing";
  if (label.hidden) check.checked = false;
  document.querySelectorAll('[data-cmd="handover-export"]').forEach((el) => {
    const button = /** @type {HTMLButtonElement} */ (el);
    button.disabled =
      phase === "packing" ||
      (role === "elder" && (button.dataset.format !== "md" || !r.oralDrafts));
    if (button.dataset.format === "zip")
      button.textContent = t(
        phase === "packing" ? "handoverPacking" : "handoverDownload",
      );
  });
  const notice = document.querySelector("[data-handover-status]");
  notice.textContent =
    phase === "idle"
      ? role === "elder" && !r.oralDrafts
        ? t("handoverNoSelf")
        : ""
      : t(statusKeys[phase] || "handoverError");
}
export function mount() {
  installHandoverCommands({
    projectId: workspaceId,
    zip: createZipBlob,
    finalize: finalizeHandoverFiles,
    download: downloadBlob,
    status,
  });
  unsubscribe = subscribeHandover(update);
  update();
  refreshInputdemoPanel();
}
export function unmount() {
  unsubscribe?.();
  unsubscribe = null;
}
