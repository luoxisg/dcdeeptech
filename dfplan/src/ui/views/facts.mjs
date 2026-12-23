import {userMessage} from "../../application/messages.mjs";
import { taskCode } from "../../domain/workspace.mjs";
import { store } from "../../application/store.mjs";
import { commands } from "../../application/command-bus.mjs";
import { readAssertions } from "../../domain/stewardship-model.mjs";
import {
  readInputdemoSnapshot,
  parseInputdemoJsonText,
  summarizeInputdemo,
  extractPhotoRef,
  inputdemoUrl,
} from "../../adapters/inputdemo-bridge.mjs";
import { html, mount as mountHTML } from "../html.mjs";
import { t, s, field } from "../i18n.mjs";
import { pageTitle } from "../components.mjs";
export function render() {
  const state = store.getState();
  return html`${pageTitle(t("facts"), s("保留来源与不同说法，确认事实不等于项目正式验收。", "Keep sources and differing accounts. A fact confirmation is not formal project acceptance."))}
    <section class="panel stack">
      <button class="btn btn-primary full" data-cmd="assertion">
        ${t("addFact")}
      </button>
      <div data-inputdemo-facts-bridge></div>
    </section>
    <div class="stack">
      ${state.project.tasks.map((task) => {
        const parsed = readAssertions(task.outcomes || "");
        return html`<section class="panel">
          <h2>${task.id} · ${field(task, "title")}</h2>
          ${parsed.text ? html`<p class="pre-wrap">${parsed.text}</p>` : ""}${task.recovery ? html`<p>${s("恢复记录：", "Recovery: ")}${task.recovery}</p>` : ""}${parsed.assertions.map(
            (assertion) => {
              const photoId = extractPhotoRef(assertion.source);
              return html`<article class="assertion-card">
                <span class="badge"
                  >${t(assertion.status === "unverified" ? "unverified" : assertion.status)}</span
                >
                <h3>${assertion.text}</h3>
                <p>${s("来源：", "Source: ")}${assertion.source || "—"}</p>
                ${photoId
                  ? html`<p>
                      <a
                        class="btn"
                        href="${inputdemoUrl({ photoId, lang: state.language })}"
                      >
                        ${s("在老照片工作台查看原图 ↗", "Open photo in Studio ↗")}
                      </a>
                    </p>`
                  : ""}
                <p class="pre-wrap">${assertion.note}</p>
                <div class="fact-actions">
                  <button
                    class="btn btn-primary full"
                    data-cmd="fact-status"
                    data-task-id="${task.id}"
                    data-id="${assertion.id}"
                    data-status="confirmed"
                  >
                    ${t("confirmFact")}</button
                  ><button
                    class="btn full"
                    data-cmd="fact-status"
                    data-task-id="${task.id}"
                    data-id="${assertion.id}"
                    data-status="conflict"
                  >
                    ${t("reviewFact")}</button
                  ><button
                    class="btn full"
                    data-cmd="fact-note"
                    data-task-id="${task.id}"
                    data-id="${assertion.id}"
                  >
                    ${t("noteFact")}
                  </button>
                </div>
              </article>`;
            },
          )}${!parsed.assertions.length ? html`<p>${s("尚无独立事实记录。原有保全及恢复记录仍保留在任务中。", "No assertion records yet. Existing stewardship and recovery notes remain in the task.")}</p>` : ""}<button
            class="btn"
            data-cmd="assertion"
            data-task-id="${task.id}"
          >
            ${t("addFact")}</button
          ><button class="btn" data-cmd="editor" data-id="${task.id}">
            ${s("查看分工与保全记录", "View stewardship records")}
          </button>
        </section>`;
      })}
    </div>`;
}
export function mount() {
  const host = document.querySelector("[data-inputdemo-facts-bridge]");
  if (!host) return;
  void readInputdemoSnapshot().then((snap) => {
    const target = document.querySelector("[data-inputdemo-facts-bridge]");
    if (!target) return;
    const state = store.getState(),
      sum = summarizeInputdemo(snap),
      photoTask = state.project.tasks.find((task) => task.id === taskCode(6)),
      existingRefs = new Set(
        readAssertions(photoTask?.outcomes || "")
          .assertions.map((a) => extractPhotoRef(a.source))
          .filter(Boolean)
          .map((id) => "photo:" + id),
      ),
      syncable = sum.assertions.filter(
        (a) => a.sensitivity !== "sealed" && !existingRefs.has(a.evidenceRef),
      );
    mountHTML(
      target,
      html`<div class="stack">
        <h3>${s("来自老照片工作台（inputdemo）的照片事实", "Photo Evidence from Photo Studio (inputdemo)")}</h3>
        <p>
          ${sum.exists
            ? s(
                `本浏览器共检测到 ${sum.totalPhotos} 张照片（已核实 ${sum.confirmed} · 待核实 ${sum.unverified} · 有冲突 ${sum.conflict} · 已封存 ${sum.sealed}，封存条目不会自动同步），有 ${syncable.length} 条可同步到 ${taskCode(6)}。`,
                `Found ${sum.totalPhotos} photos in this browser (${sum.confirmed} verified · ${sum.unverified} unverified · ${sum.conflict} conflict · ${sum.sealed} sealed skipped), with ${syncable.length} ready to sync into ${taskCode(6)}.`,
              )
            : s(
                "本浏览器尚未打开老照片工作台，可直接打开标注，或导入跨设备导出的 inputdemo JSON（album_records.json / facts_and_assertions.json）。",
                "Photo Studio is not initialized in this browser yet. Open it or import an exported inputdemo JSON file.",
              )}
        </p>
        <div class="handover-secondary">
          ${syncable.length
            ? html`<button class="btn btn-primary" type="button" data-sync-facts>
                ${s(`同步 ${syncable.length} 条照片事实到 ${taskCode(6)}`, `Sync ${syncable.length} photo facts to ${taskCode(6)}`)}
              </button>`
            : ""}
          <label class="btn">
            ${s("导入 inputdemo JSON", "Import inputdemo JSON")}
            <input type="file" accept=".json,application/json" hidden data-inputdemo-file />
          </label>
          <a class="btn" href="${inputdemoUrl({ lang: state.language })}">
            ${s("打开老照片工作台 ↗", "Open Photo Studio ↗")}
          </a>
        </div>
      </div>`,
    );
    target.querySelector("[data-sync-facts]")?.addEventListener("click", () => {
      void commands
        .run("sync-inputdemo-facts", { taskId: taskCode(6), items: syncable })
        .catch((err) => store.update({ error: userMessage(err) }));
    });
    target
      .querySelector("[data-inputdemo-file]")
      ?.addEventListener("change", async (ev) => {
        const input = /** @type {HTMLInputElement} */ (ev.currentTarget);
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        try {
          const parsed = parseInputdemoJsonText(await file.text());
          const fileSum = summarizeInputdemo(parsed);
          await commands.run("sync-inputdemo-facts", {
            taskId: taskCode(6),
            items: fileSum.assertions,
          });
        } catch (err) {
          store.update({ error: userMessage(err) });
        }
      });
  });
}
