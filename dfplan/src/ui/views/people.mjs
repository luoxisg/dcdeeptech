import {userMessage} from "../../application/messages.mjs";
import { store } from "../../application/store.mjs";
import { canManagePeople } from "../../application/actions.mjs";
import { commands } from "../../application/command-bus.mjs";
import { normalizePersonName } from "../../domain/people-model.mjs";
import {
  readInputdemoSnapshot,
  summarizeInputdemo,
  inputdemoUrl,
} from "../../adapters/inputdemo-bridge.mjs";
import { html, mount as mountHTML } from "../html.mjs";
import { t, s } from "../i18n.mjs";
import { pageTitle } from "../components.mjs";
export function render() {
  const state = store.getState(),
    manage = canManagePeople() && state.peopleReady;
  return html`${pageTitle(t("people"), s("人员分工与网站访问权限分别管理。", "The people directory does not grant website access."))}${state.mode === "demo" ? html`<button class="btn" data-cmd="demo-guest" aria-pressed="${state.demoGuest}">${state.demoGuest ? s("退出访客权限体验", "Leave Guest preview") : s("体验访客权限", "Try Guest permissions")}</button>` : ""}${state.peopleError ? html`<p class="notice error" role="alert">${state.peopleError}</p>` : ""}${manage ? html`<button class="btn btn-primary" data-cmd="person-dialog">${s("增加一位人员", "Add a person")}</button>` : ""}
    <section class="panel stack" data-inputdemo-people-sync></section>
    <div class="stack">
      ${(state.peopleReady ? state.people : []).map(
        (person) =>
          html`<article class="panel">
            <h2>${person.displayName}</h2>
            <p>
              ${person.responsibility || s("分工待确认", "Responsibility to confirm")}
            </p>
            <span class="badge"
              >${person.active ? s("在册", "Active") : s("已移出，历史保留", "Removed; history retained")}</span
            >
            <div class="stack actions">
              <button
                class="btn"
                data-cmd="dashboard-focus"
                data-person="${person.id}"
              >
                ${s("查看任务", "View actions")}</button
              ><a
                class="btn"
                href="${inputdemoUrl({ personName: person.displayName, lang: state.language })}"
              >
                ${s("查看老照片 ↗", "View photos ↗")}
              </a>${manage ? html`<button class="btn" data-cmd="person-active" data-id="${person.id}" data-active="${!person.active}">${person.active ? s("移出名单", "Remove from directory") : s("恢复人员", "Restore person")}</button>` : ""}
            </div>
          </article>`,
      )}
    </div>
    ${!state.peopleReady ? html`<p>${t("loading")}</p>` : !state.people.length ? html`<p>${s("名单暂时为空。", "The directory is empty.")}</p>` : ""}`;
}
export function mount() {
  const box = document.querySelector("[data-inputdemo-people-sync]");
  if (!box) return;
  void readInputdemoSnapshot().then((snap) => {
    const target = document.querySelector("[data-inputdemo-people-sync]");
    if (!target) return;
    const state = store.getState(),
      manage = canManagePeople() && state.peopleReady,
      sum = summarizeInputdemo(snap);
    const existing = new Set(
      (state.people || []).map((p) => normalizePersonName(p.displayName)),
    );
    const missing = sum.people.filter(
      (p) => !existing.has(normalizePersonName(p.displayName)),
    );
    mountHTML(
      target,
      html`<h2>${s("老照片工作台人物联动", "Photo Studio People Sync")}</h2>
        <p>
          ${sum.exists
            ? s(
                `本浏览器老照片工作台共有 ${sum.peopleCount} 位人物，其中 ${missing.length} 位尚未加入本计划名单。`,
                `Local Photo Studio has ${sum.peopleCount} people (${missing.length} not yet in this directory).`,
              )
            : s(
                "打开老照片工作台标注人物后，可在此一键同步人物名单，并按人名直达对应照片。",
                "Annotate people in Photo Studio to sync them here and jump directly to their photos.",
              )}
        </p>
        <div class="handover-secondary">
          <a class="btn" href="${inputdemoUrl({ lang: state.language })}">
            ${s("打开老照片工作台 ↗", "Open Photo Studio ↗")}
          </a>
          ${manage && missing.length
            ? html`<button class="btn btn-primary" type="button" data-sync-people>
                ${s(`同步 ${missing.length} 位新人物到名单`, `Sync ${missing.length} new people`)}
              </button>`
            : ""}
        </div>`,
    );
    target.querySelector("[data-sync-people]")?.addEventListener("click", () => {
      void commands.run("sync-inputdemo-people", { items: missing }).catch((err) =>
        store.update({ error: userMessage(err) }),
      );
    });
  });
}
