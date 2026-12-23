import { html } from "../html.mjs";
import { s,t } from "../i18n.mjs";
import { pageTitle } from "../components.mjs";
export function render(){return html`${pageTitle(t("interview"))}
<section class="panel stack"><p>${s("请先征得受访者同意。录音草稿保存在本浏览器，可回放、转写或删除。","Ask for consent first. Review, transcribe or delete drafts in this browser.")}</p>
<button class="btn btn-primary full" data-cmd="voice-open">${s("打开录音与回放","Open recorder and playback")}</button></section>`;}
