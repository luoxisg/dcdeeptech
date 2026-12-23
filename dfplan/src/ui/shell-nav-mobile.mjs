import { store } from "../application/store.mjs";
import { html } from "./html.mjs";
import { t, s } from "./i18n.mjs";
import { icon } from "./icons.mjs";
export function renderMobileNav() {
  const view = store.getState().view;
  return html`<div class="mobile-tabs" data-primary-output="handover">
    ${[
      ["overview", "home", "overview"],
      ["list", "tasks", "tasks"],
      ["facts", "facts", "facts"],
      ["digitization", "capture", "digitization"],
    ].map(
      ([route, picture, label]) =>
        html`<button
          class="tab-item"
          aria-label="${t(label)}"
          data-cmd="navigate"
          data-view="${route}"
          aria-current="${(route === "list" ? ["list", "board", "timeline"].includes(view) : view === route) ? "page" : "false"}"
        >
          ${icon(picture)}<span
            >${{ overview: s("总览", "Home"), tasks: s("任务", "Tasks"), facts: s("核实", "Facts"), digitization: s("采集", "Scan") }[label]}</span
          >
        </button>`,
    )}
    <button class="tab-item" data-cmd="voice-open">
      ${icon("microphone")}<span>${s("访谈", "Talk")}</span>
    </button>
  </div>`;
}
