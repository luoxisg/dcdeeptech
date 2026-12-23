import { registerHandoverRecordings } from "../application/handover.mjs";
import { html, mount } from "./html.mjs";
import { store } from "../application/store.mjs";

import { createRecordingSession } from "../application/recording-session.mjs";
import { recordingPrompt, recordingTime } from "../domain/recording-model.mjs";
import {
  createBrowserRecorder,
  recordingBrowserIO,
  downloadRecordingFile,
  downloadRecordingNotes,
} from "../adapters/media-recorder.mjs";
import { createLocalASRClient } from "../adapters/local-asr-client.mjs";
import { transcriptionSummary } from "../domain/local-asr-model.mjs";
import { browserTranscriptionSupported } from "../adapters/browser-transcription.mjs";
import { installSwipeDismiss } from "./keyboard-viewport.mjs";
import { openDrafts } from "../adapters/recording-drafts.mjs";
let drafts = null,
  generation = 0,
  failed = false;
function draftFailure() {
  failed = true;
  const node = document.querySelector(".draft-warning");
  if (node)
    node.textContent =
      store.getState().language === "en"
        ? "Local backup failed. Download recordings before leaving."
        : "本机自动保存失败，请在离开前下载录音。";
}
function releaseDrafts() {
  generation++;
  drafts?.close();
  drafts = null;
  failed = false;
}
const localASR = createLocalASRClient();
const session = createRecordingSession({
  localTranscribe: localASR.transcribe,
  cancelLocal: localASR.cancel,
  ...recordingBrowserIO,
  capture: ({ recordingId, ...options }) => {
    const target = drafts,
      startedAt = new Date().toISOString();
    let index = 0;
    return createBrowserRecorder({
      ...options,
      onChunk(blob) {
        if (target && target === drafts)
          void target
            .append(recordingId, index++, blob, startedAt)
            .catch(draftFailure);
      },
    });
  },
});
registerHandoverRecordings(() => session.snapshot(), session.subscribe);
let activeClose = null;
const persisted = new WeakSet();
session.subscribe(({ clips }) => {
  if (!drafts) return;
  for (const clip of clips) {
    if (persisted.has(clip) || (!clip.consent?.recording && !clip.incomplete))
      continue;
    persisted.add(clip);
    void drafts.complete(clip).catch(draftFailure);
  }
});
store.subscribe((next, previous) => {
  if (
    previous.mode !== next.mode ||
    previous.session.user?.uid !== next.session.user?.uid ||
    (previous.ready && !next.ready)
  ) {
    releaseDrafts();
    session.clear();
    void activeClose?.(true);
  }
});
window.addEventListener("pagehide", () => {
  releaseDrafts();
  session.clear();
  void activeClose?.(true);
});
window.addEventListener("beforeunload", (event) => {
  if (session.pending()) {
    event.preventDefault();
    event.returnValue = "";
  }
});
/** Local audio recording with optional transcription. */
export async function openVoiceOverlay({
  lang = "zh",
  largeText = true,
  onTextScaleChange = (_value) => {},
} = {}) {
  const host = document.getElementById("voice-overlay-root");
  if (!host || host.childElementCount) return;
  const state = store.getState(),
    ticket = generation;
  if (!state.ready) return;
  if (!drafts) {
    try {
      const scope =
        state.mode === "formal"
          ? "account:" + state.session.user.uid
          : state.mode;
      const db = await openDrafts(scope);
      if (ticket !== generation) {
        db.close();
        return;
      }
      drafts = db;
      const clips = await db.read();
      if (ticket !== generation) return;
      clips.forEach((c) => persisted.add(c));
      session.restore(clips);
    } catch {
      draftFailure();
    }
  }
  if (ticket !== generation) return;
  const s = (zh, en) => (lang === "en" ? en : zh),
    app = document.getElementById("app"),
    previousFocus = /** @type {HTMLElement} */ (document.activeElement),
    wasInert = app.inert,
    speechSupported = browserTranscriptionSupported();
  if (!speechSupported)
    session.transcription(false, session.snapshot().transcriptionLanguage);
  let closing = false,
    unsubscribe = null;
  app.inert = true;
  const q = (selector) => host.querySelector(selector);
  const text = (selector, value) => {
    const el = q(selector);
    if (el && el.textContent !== value) el.textContent = value;
  };
  const errorText = (code) =>
    ({
      permission: s(
        "未获麦克风权限。请在浏览器网站设置中允许麦克风后重试。",
        "Microphone permission denied. Allow it in browser site settings and try again.",
      ),
      "no-device": s(
        "未找到麦克风，请连接设备后重试。",
        "No microphone found. Connect one and try again.",
      ),
      unsupported: s(
        "此浏览器不支持录音。请在 HTTPS 页面使用 Samsung Internet、Chrome 或 Safari。",
        "Recording is unavailable. Use Samsung Internet, Chrome or Safari on HTTPS.",
      ),
      empty: s(
        "这段未产生有效音频，请重新录制。",
        "No audio was captured. Please record again.",
      ),
      limit: s(
        "本页录音已达约 128 MB，请下载并重置后继续。",
        "This session has reached about 128 MB. Download and reset before continuing.",
      ),
      "stop-timeout": s(
        "未能完成这段录音，请先检查已有片段。",
        "This clip could not be finalized. Check your existing clips.",
      ),
      "recording-failed": s(
        "录音设备不可用或已中断，请检查麦克风。",
        "The microphone is unavailable or was interrupted. Please check the device.",
      ),
    })[code] ||
    s(
      "录音未能完成，请检查已有片段后重试。",
      "Recording could not finish. Check existing clips and retry.",
    );
  mount(
    host,
    html`<section
      class="voice-overlay recorder-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recorder-title"
      tabindex="-1"
    >
      <header class="voice-header">
        <div>
          <span class="recorder-brand"
            >DeepFamily · ${s("口述记忆", "Oral history")}</span
          >
          <h2 id="recorder-title">${s("口述访谈", "Oral history")}</h2>
        </div>
        <div>
          <button
            data-recording="scale"
            aria-label="${s("切换适老大字", "Toggle elder text")}"
            aria-pressed="${largeText}"
          >
            Aa</button
          ><button data-recording="reset">${s("重置", "Reset")}</button
          ><button
            data-recording="close"
            aria-label="${s("关闭访谈", "Close interview")}"
          >
            ×
          </button>
        </div>
      </header>
      <div class="recorder-body">
        <section class="recorder-stage">
          <span class="badge">${s("录音与回放", "Record and review")}</span>
          <p class="recording-round"></p>
          <p class="recording-state" role="status"></p>
          <button
            class="voice-orb recording-orb"
            data-recording="orb"
            aria-label="${s("开始或结束本段录音", "Start or stop this recording")}"
          >
            <span aria-hidden="true">●</span></button
          ><strong class="recording-timer">00:00</strong>
          <h3 class="recording-prompt"></h3>
          <label class="recorder-consent"
            ><input type="checkbox" data-recording-consent /><span
              >${s("已征得受访者同意，在本机录音并自动保存草稿。", "I have the narrator’s consent to record and save drafts on this device.")}</span
            ></label
          >
          <section class="recorder-transcription">
            <label class="recorder-consent"
              ><input type="checkbox" data-transcription-enable /><span
                >${s("开启免费实时转写（同意浏览器服务处理语音，可能联网）", "Enable free live transcription (allow the browser service to process speech, possibly online)")}</span
              ></label
            >
            <label
              >${s("识别语言（实时 / 本机）", "Language (live / on-device)")}<select
                data-transcription-language
              >
                <option value="zh-CN">
                  ${s("普通话", "Mandarin Chinese")}
                </option>
                <option value="en-SG">
                  ${s("英语（新加坡）", "English (Singapore)")}
                </option>
              </select></label
            >
            <p>
              ${speechSupported ? s("无需 API 密钥，仅新录音实时转写；结果需核对。服务可能联网或跨境处理；敏感访谈可关闭此开关。可用性取决于浏览器及网络。", "No API key. Live transcription for new recordings; review all text. The provider may process speech online or abroad. Availability varies; keep transcription off for sensitive material.") : s("当前浏览器不支持实时转写。可尝试 Android Chrome；录音和手工笔记仍可使用。", "This browser does not support live transcription. Try Android Chrome; audio recording and manual notes still work.")}
            </p>
            <p data-transcription-status role="status"></p>
            <button class="btn full" data-recording="speech-retry">
              ${s("重试文字识别（录音继续）", "Retry recognition (keep recording)")}
            </button>
            <p
              class="transcription-live pre-wrap"
              data-live-transcript
              aria-label="${s("实时转写文字，待核实", "Live transcript, unverified")}"
            ></p>
          </section>
          <p class="recording-notice" role="status"></p>
          <p class="draft-warning" role="alert"></p>
          <p class="recording-error" role="alert"></p>
          <p class="recorder-hint">
            ${s("录音草稿自动保存在本浏览器，重置可删除。共用设备或演示版请在离开前下载并重置。请勿依赖浏览器作为唯一备份。", "Audio drafts are saved in this browser until reset. On shared devices or in demo mode, download and reset before leaving. Keep a separate backup.")}
          </p>
          <button class="btn" data-recording="review">
            ${s("回放与下载已有录音", "Play & download saved clips")}
          </button>
          <label class="btn full"
            >${s("导入已下载的录音，免费转文字", "Import a saved recording for free transcription")}<input
              type="file"
              data-import-audio
              accept=".webm,.wav,.m4a,.mp4,.ogg,.mp3,.aac"
          /></label>
          <p>
            ${s("录音可在回放面板点击‘本机免费转写’。首次需下载约 70–100 MB Whisper 模型及运行文件；音频不上传。每段最多 5 分钟 / 12 MB，手机处理可能需数分钟。", "Use ‘Transcribe on this device’ in playback. First use downloads about 70–100 MB of Whisper model/runtime files; audio is not uploaded. Up to 5 minutes / 12 MB per clip. Processing on phones may take several minutes.")}
          </p>
        </section>
      </div>
      <footer class="voice-controls">
        <button
          class="recording-start"
          data-recording="start"
          aria-describedby="recording-start-hint"
        >
          ${s("开始录音", "Start recording")}
        </button>
        <p id="recording-start-hint" class="recording-start-hint">
          ${s("请先勾选受访者同意，再开始录音。", "Confirm the narrator’s consent before recording.")}
        </p>
        <button data-recording="mute">${s("静音", "Mute")}</button
        ><button data-recording="pause">${s("暂停", "Pause")}</button
        ><button data-recording="done">
          ${s("我说完了 · 下一轮", "Done · next question")}</button
        ><button data-recording="finish">
          ${s("结束并整理初稿", "Finish & review notes")}
        </button>
      </footer>
      <div class="recording-sheet-host"></div>
    </section>`,
  );
  const update = () => {
    if (!host.childElementCount) return;
    const state = session.snapshot(),
      active = ["recording", "paused"].includes(state.phase),
      busy =
        ["requesting", "stopping"].includes(state.phase) ||
        (state.localJob && state.localJob.stage !== "error");
    text(
      ".recording-round",
      state.round < 3
        ? `${s("第", "Round ")} ${state.round + 1} / 3 ${s("轮", "")}`
        : s("补充录音", "Additional recording"),
    );
    const statuses = {
      idle: state.clips.length
        ? s(
            "可回放上一段或继续录音",
            "Saved on this page; record more when ready",
          )
        : s(
            "勾选同意后，点击光球开始录音",
            "Confirm consent, then tap the orb to record",
          ),
      requesting: s("等待麦克风授权…", "Waiting for microphone permission…"),
      recording: state.muted
        ? s("已静音 · 正在录制静音", "Muted · recording silence")
        : s("正在真实录音", "Recording your microphone"),
      paused: s("录音已暂停", "Recording paused"),
      stopping: s("正在结束并保留音频…", "Finalizing and retaining audio…"),
    };
    text(".recording-state", statuses[state.phase]);
    const speechToggle = /** @type {HTMLInputElement} */ (
        q("[data-transcription-enable]")
      ),
      speechLanguage = /** @type {HTMLSelectElement} */ (
        q("[data-transcription-language]")
      );
    speechToggle.checked = state.transcriptionEnabled;
    speechToggle.disabled = !speechSupported || state.phase !== "idle";
    speechLanguage.value = state.transcriptionLanguage;
    speechLanguage.disabled = state.phase !== "idle" || !!busy;
    const speechMessages = {
      off: state.transcriptionEnabled
        ? s(
            "将随下一段录音启动免费转写。",
            "Free transcription starts with the next recording.",
          )
        : s(
            "转写未开启，仍可正常录音。",
            "Transcription is off; audio recording still works.",
          ),
      starting: s(
        "正在启动浏览器语音识别…",
        "Starting browser speech recognition…",
      ),
      listening: s(
        "正在实时转写，机器文字需核对。",
        "Transcribing live; review the machine-generated text.",
      ),
      paused: s("转写已暂停。", "Transcription paused."),
      waiting: s(
        "暂未识别到语音，录音仍在继续。",
        "No speech recognized yet; audio recording continues.",
      ),
      reconnecting: s(
        "正在重启浏览器识别，录音保持继续。",
        "Restarting browser recognition; audio recording continues.",
      ),
      finishing: s(
        "正在等待最后的识别文字…",
        "Waiting for final recognition results…",
      ),
      complete: s(
        "转写已结束，请回放核对。",
        "Transcription ended; check against the audio.",
      ),
      partial: s(
        "仅保留部分转写，请回放补充核对。",
        "Partial transcript retained; review and complete it from the audio.",
      ),
      empty: s(
        "未获得转写文字，可使用录音补记。",
        "No transcript received; use the audio to add notes.",
      ),
      stopped: s(
        "浏览器识别已停止，可在下一段录音重试。",
        "Browser recognition stopped; retry on the next clip.",
      ),
      unsupported: s(
        "当前浏览器不支持语音识别。",
        "Speech recognition is unavailable in this browser.",
      ),
      error: s(
        "转写服务未完成，原始录音仍保留。",
        "Transcription did not complete; the audio is retained.",
      ),
    };
    const speechErrors = {
      network: s(
        "网络或浏览器识别服务不可用。",
        "Network or browser recognition service unavailable.",
      ),
      "not-allowed": s(
        "识别服务未获授权。",
        "Recognition service permission denied.",
      ),
      "service-not-allowed": s(
        "浏览器未开放识别服务。",
        "Browser recognition service not permitted.",
      ),
      "text-limit": s(
        "已达本段文字长度上限，请用下一段继续。",
        "Transcript limit reached; continue in the next clip.",
      ),
      "language-not-supported": s(
        "服务不支持当前识别语言。",
        "The service does not support this recognition language.",
      ),
    };
    text(
      "[data-transcription-status]",
      (speechMessages[state.transcriptionStatus] || speechMessages.error) +
        (state.transcriptionError
          ? " " +
            (speechErrors[state.transcriptionError] ||
              s(
                "请核对权限、网络或更换浏览器；录音可继续。",
                "Check permissions/network or try another browser; recording can continue.",
              ))
          : ""),
    );
    text("[data-live-transcript]", state.liveTranscript);
    const retry = /** @type {HTMLButtonElement} */ (
      q('[data-recording="speech-retry"]')
    );
    retry.hidden =
      !state.transcriptionEnabled ||
      !speechSupported ||
      state.phase !== "recording" ||
      !["error", "stopped"].includes(state.transcriptionStatus);
    retry.disabled =
      state.phase !== "recording" ||
      state.muted ||
      !["error", "stopped"].includes(state.transcriptionStatus) ||
      state.transcriptionError === "text-limit";

    text(".recording-timer", recordingTime(state.elapsed));
    text(
      ".recording-prompt",
      recordingPrompt(state.round)[lang === "en" ? 1 : 0],
    );
    const start = /** @type {HTMLButtonElement} */ (
      q('[data-recording="start"]')
    );
    start.hidden = state.phase !== "idle";
    start.disabled = !!busy || !state.consent;
    const hint = /** @type {HTMLElement} */ (q(".recording-start-hint"));
    hint.hidden = state.phase !== "idle" || state.consent;
    for (const action of ["mute", "pause", "done", "finish"])
      /** @type {HTMLElement} */ (q(`[data-recording="${action}"]`)).hidden =
        state.phase === "idle";
    const orb = /** @type {HTMLButtonElement} */ (q('[data-recording="orb"]'));
    orb.disabled = busy || (!active && !state.consent);
    orb.dataset.recordingState = state.phase;
    orb.setAttribute(
      "aria-label",
      active
        ? s("结束并保存本段录音", "Stop and retain this clip")
        : s("开始真实录音", "Start real recording"),
    );
    text(".recording-orb span", active ? "■" : "●");
    const consent = /** @type {HTMLInputElement} */ (
      q("[data-recording-consent]")
    );
    consent.checked = state.consent;
    consent.disabled = state.phase !== "idle";
    for (const action of ["mute", "pause", "done"]) {
      const button = /** @type {HTMLButtonElement} */ (
        q(`[data-recording="${action}"]`)
      );
      button.disabled = !active;
    }
    /** @type {HTMLButtonElement} */ (q('[data-recording="finish"]')).disabled =
      busy || (!active && !state.clips.length);
    /** @type {HTMLButtonElement} */ (q('[data-recording="review"]')).disabled =
      busy || (!active && !state.clips.length);
    text(
      '[data-recording="mute"]',
      state.muted ? s("取消静音", "Unmute") : s("静音", "Mute"),
    );
    q('[data-recording="mute"]').setAttribute(
      "aria-pressed",
      String(state.muted),
    );
    text(
      '[data-recording="pause"]',
      state.phase === "paused"
        ? s("继续录音", "Resume recording")
        : s("暂停", "Pause"),
    );
    text(
      ".recording-notice",
      state.notice === "limit"
        ? errorText("limit")
        : state.notice === "device"
          ? s(
              "设备已中断，已尽量保留音频，请回放检查。",
              "The device stopped. Available audio was retained; check playback.",
            )
          : state.notice === "saved"
            ? s(
                "本段尚未下载，请及时备份。",
                "This clip is held on this page; it is not yet downloaded.",
              )
            : "",
    );
    text(".recording-error", state.error ? errorText(state.error) : "");
    const job = state.localJob;
    const localErrors = {
      "file-size": s("文件为空或超过 12 MB。", "Empty file or over 12 MB."),
      "too-long": s(
        "超过 5 分钟，请先分段。",
        "Over 5 minutes; split the recording first.",
      ),
      silent: s(
        "未检测到有效声音，请回放检查。",
        "No audible signal detected; check playback.",
      ),
      decode: s(
        "浏览器无法解码此音频。请尝试 WAV、WebM 或 M4A。",
        "Cannot decode audio. Try WAV, WebM or M4A.",
      ),
      "no-text": s(
        "模型未返回文字，请检查录音及语言。",
        "The model returned no text. Check audio and language.",
      ),
      "model-failed": s(
        "模型加载或运算失败。请检查网络及可用内存，再重试；录音仍保留。",
        "Model loading/inference failed. Check network and memory, then retry; audio is retained.",
      ),
      timeout: s(
        "处理超时，录音仍保留。请分短段重试。",
        "Processing timed out. Audio retained; try a shorter clip.",
      ),
    };
    host
      .querySelectorAll('[data-recording="local-transcribe"]')
      .forEach((el) => {
        const button = /** @type {HTMLButtonElement} */ (el),
          clip = state.clips.find((c) => c.id === button.dataset.id);
        button.disabled =
          !!clip?.transcriptEdited || !!(job && job.stage !== "error");
        const status = q(`[data-local-status="${button.dataset.id}"]`);
        if (status)
          status.textContent =
            job?.id === button.dataset.id
              ? job.stage === "error"
                ? localErrors[job.error] ||
                  s(
                    "转写未完成，请重试。",
                    "Transcription failed; please retry.",
                  )
                : job.stage === "processing"
                  ? s("正在本机识别，请稍候…", "Transcribing on this device…")
                  : job.stage === "decoding"
                    ? s("正在读取录音…", "Decoding audio…")
                    : `${s("正在下载模型", "Downloading model")} ${job.file || ""} ${Math.round(job.progress || 0)}%`
              : "";
        const summary = q(`[data-transcript-summary="${button.dataset.id}"]`);
        if (summary && clip)
          summary.textContent = transcriptionSummary(clip, lang);
      });
    host.querySelectorAll('[data-recording="local-cancel"]').forEach((el) => {
      /** @type {HTMLElement} */ (el).hidden = !job || job.stage === "error";
    });
    const draft = q("[data-recording-draft]");
    if (draft) draft.textContent = session.draft(lang);
  };
  function closeSheet() {
    session.cancelLocal();
    const dialog = /** @type {HTMLDialogElement|null} */ (q("dialog"));
    dialog?.querySelectorAll("audio").forEach((audio) => audio.pause());
    dialog?.close();
    mount(q(".recording-sheet-host"), html``);
    /** @type {HTMLElement} */ (q('[data-recording="orb"]')).focus({
      preventScroll: true,
    });
  }
  function sheet(kind) {
    const state = session.snapshot();
    const review = kind === "review";
    mount(
      q(".recording-sheet-host"),
      html`<dialog
        class="sheet recorder-sheet"
        aria-labelledby="recording-sheet-title"
      >
        <div class="sheet-form">
          <header class="sheet-heading">
            <div
              class="sheet-handle"
              data-sheet-handle
              aria-hidden="true"
            ></div>
            <h2 id="recording-sheet-title">
              ${review ? s("录音回放与访谈笔记", "Recordings & interview notes") : s("清空本机录音草稿？", "Clear this profile’s saved recordings?")}
            </h2>
            <button
              class="btn"
              data-recording="dismiss"
              aria-label="${s("关闭面板", "Close panel")}"
            >
              ×
            </button>
          </header>
          <div class="sheet-body">
            ${
              review
                ? html`<p>
                      ${s("请逐段回放并下载。机器文字须核对；原始机器文字会一同导出。本机转写首次需下载约 70–100 MB 公开模型及运行文件，不上传录音。每段最多 5 分钟 / 12 MB，手机处理可能需数分钟。", "Check and download each recording. Review machine text; originals are included in exports. On-device transcription first downloads about 70–100 MB of public model/runtime files; audio is not uploaded. Limit: 5 minutes / 12 MB per clip. Phones may take several minutes.")}
                      <label
                        >${s("本机转写语言", "On-device language")}<select
                          data-local-language
                        >
                          <option value="zh-CN">
                            ${s("普通话", "Mandarin Chinese")}
                          </option>
                          <option value="en-SG">${s("英语", "English")}</option>
                        </select></label
                      >
                    </p>
                    ${state.clips.map(
                      (clip, index) =>
                        html`<article class="panel recording-clip">
                          <h3>
                            ${s("片段", "Clip")} ${index + 1} ·
                            ${s("第", "Round ")} ${clip.round + 1}${s("轮", "")}
                            · ${recordingTime(clip.duration)}
                          </h3>
                          <p>${clip.prompt[lang === "en" ? 1 : 0]}</p>
                          ${clip.incomplete ? html`<p class="notice">${s("此段曾中断，请检查完整性。", "This clip was interrupted; check completeness.")}</p>` : ""}<audio
                            controls
                            preload="metadata"
                            src="${clip.url}"
                            aria-label="${s("回放片段", "Play clip")} ${index + 1}"
                          ></audio
                          ><button
                            class="btn full"
                            data-recording="download"
                            data-id="${clip.id}"
                          >
                            ${s("下载本段录音", "Download this recording")}
                            (.${clip.filename.split(".").pop()})
                          </button>
                          <p
                            class="notice"
                            data-transcript-summary="${clip.id}"
                          >
                            ${transcriptionSummary(clip, lang)}
                          </p>
                          <button
                            class="btn full"
                            data-recording="local-transcribe"
                            data-id="${clip.id}"
                          >
                            ${s("本机免费转写这段录音", "Transcribe this clip on this device")}
                          </button>
                          <p>
                            ${clip.transcriptEdited ? s("本段已人工编辑，保留您的文字。如需重转，请重新导入原录音。", "Manual edits are protected. Import the original audio again to retranscribe.") : s("点击后下载公开模型并在本设备处理录音。结果必须对照录音核实。", "Click to download the public model and process audio on this device. Verify results against the recording.")}
                          </p>
                          <p data-local-status="${clip.id}" role="status"></p>
                          <button
                            class="btn full"
                            data-recording="local-cancel"
                            hidden
                          >
                            ${s("取消本机转写", "Cancel local transcription")}
                          </button>
                          <label
                            >${s("转写文字（待核实，可编辑）", "Transcript (unverified, editable)")}<textarea
                              rows="4"
                              maxlength="12000"
                              data-recording-transcript="${clip.id}"
                            >
${clip.transcript || ""}</textarea>
                          </label>
                          ${
                            clip.machineTranscript
                              ? html`<details>
                                  <summary>
                                    ${s("查看原始机器转写", "View original machine transcript")}
                                  </summary>
                                  <p class="pre-wrap">
                                    ${clip.machineTranscript}
                                  </p>
                                </details>`
                              : ""
                          }
                          <label
                            >${s("本段文字笔记（选填，非自动转写）", "Manual notes (optional; not auto-transcribed)")}<textarea
                              data-recording-note="${clip.id}"
                              rows="3"
                              maxlength="12000"
                            >
${clip.note}</textarea>
                          </label>
                        </article>`,
                    )}
                    <details>
                      <summary>
                        ${s("查看待核实初稿", "View unverified notes draft")}
                      </summary>
                      <pre class="pre-wrap" data-recording-draft>
${session.draft(lang)}</pre>
                    </details>`
                : html`<p>
                    ${s("这会删除本浏览器当前身份的全部录音草稿和笔记，无法恢复。需要保留时，请先取消并下载。正式家族数据不受影响。", "This permanently clears this profile’s saved recordings and notes. Cancel and download first if you need them. Live family records are unaffected.")}
                  </p>`
            }
            <p class="recording-sheet-notice" role="status"></p>
          </div>
          <footer class="sheet-actions">
            <button class="btn" data-recording="dismiss">
              ${s("返回", "Back")}</button
            ><button
              class="btn btn-primary"
              data-recording="${review ? "notes" : "confirm-reset"}"
            >
              ${review ? s("导出初稿 TXT", "Export notes TXT") : s("确认清空", "Confirm clear")}
            </button>
          </footer>
        </div>
      </dialog>`,
    );
    const dialog = /** @type {HTMLDialogElement} */ (q("dialog"));
    const language = /** @type {HTMLSelectElement} */ (
      q("[data-local-language]")
    );
    if (language) language.value = state.transcriptionLanguage;
    dialog.showModal();
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeSheet();
    });
    installSwipeDismiss(dialog, closeSheet);
    update();
  }
  async function close(force = false) {
    if (closing) return;
    closing = true;
    if (!force) await session.leave();
    unsubscribe?.();
    host.removeEventListener("click", click);
    host.removeEventListener("input", input);
    host.removeEventListener("keydown", keydown);
    host.querySelectorAll("audio").forEach((audio) => audio.pause());
    q("dialog")?.close();
    mount(host, html``);
    app.inert = wasInert;
    activeClose = null;
    if (previousFocus?.isConnected)
      previousFocus.focus({ preventScroll: true });
    else
      /** @type {HTMLElement} */ (
        document.querySelector('[data-cmd="voice-open"]')
      )?.focus({ preventScroll: true });
  }
  async function click(event) {
    event.stopPropagation();
    const button = event.target.closest("[data-recording]");
    if (!button || button.disabled) return;
    const action = button.dataset.recording;
    try {
      if (action === "start") await session.start();
      if (action === "orb") {
        if (session.snapshot().phase === "idle") await session.start();
        else await session.stop(false);
      }
      if (action === "local-cancel") session.cancelLocal();
      if (action === "local-transcribe") {
        const id = button.dataset.id;
        await session.transcribeClip(
          id,
          /** @type {HTMLSelectElement} */ (q("[data-local-language]"))
            ?.value || session.snapshot().transcriptionLanguage,
        );
        const clip = session.snapshot().clips.find((c) => c.id === id);
        const field = /** @type {HTMLTextAreaElement} */ (
          q(`[data-recording-transcript="${id}"]`)
        );
        if (field && clip && !clip.transcriptEdited)
          field.value = clip.transcript || "";
      }
      if (action === "speech-retry") session.retryTranscription();
      if (action === "pause") session.pause();
      if (action === "mute") session.mute();
      if (action === "done") await session.stop(true);
      if (action === "review" || action === "finish") {
        await session.leave();
        sheet("review");
      }
      if (action === "reset") {
        await session.leave();
        sheet("reset");
      }
      if (action === "confirm-reset") {
        if (drafts) await drafts.clear();
        closeSheet();
        session.clear();
      }
      if (action === "dismiss") closeSheet();
      if (action === "close") await close();
      if (action === "scale") {
        largeText = !largeText;
        onTextScaleChange(largeText);
        button.setAttribute("aria-pressed", String(largeText));
      }
      if (action === "download") {
        const clip = session
          .snapshot()
          .clips.find((row) => row.id === button.dataset.id);
        if (clip) {
          downloadRecordingFile(clip.url, clip.filename);
          session.downloaded(clip.id);
          text(
            ".recording-sheet-notice",
            s(
              "下载已交给浏览器，请检查文件。",
              "Download requested; check the file in Downloads.",
            ),
          );
        }
      }
      if (action === "notes") {
        downloadRecordingNotes(session.draft(lang));
        session.notesDownloaded();
        text(
          ".recording-sheet-notice",
          s(
            "初稿已交给浏览器下载；音频须逐段另存。",
            "Notes download requested; save each audio clip separately.",
          ),
        );
      }
    } catch {
      text(".recording-error", errorText("recording-failed"));
    }
  }
  function input(event) {
    event.stopPropagation();
    if (event.target.matches("[data-import-audio]")) {
      const file = event.target.files?.[0];
      if (file) {
        try {
          session.importAudio(file);
          sheet("review");
        } catch (error) {
          text(
            ".recording-error",
            s(
              "无法导入：请选 12 MB 以内的音频文件，并先结束录音或转写。",
              "Import failed. Choose audio under 12 MB and finish recording/transcription first.",
            ),
          );
        }
      }
      event.target.value = "";
    }
    if (event.target.matches("[data-recording-consent]"))
      session.consent(event.target.checked);
    if (
      event.target.matches(
        "[data-transcription-enable],[data-transcription-language]",
      )
    )
      session.transcription(
        /** @type {HTMLInputElement} */ (q("[data-transcription-enable]"))
          .checked,
        /** @type {HTMLSelectElement} */ (q("[data-transcription-language]"))
          .value,
      );
    if (event.target.dataset.recordingTranscript)
      session.editTranscript(
        event.target.dataset.recordingTranscript,
        event.target.value,
      );
    if (event.target.dataset.recordingNote)
      session.note(event.target.dataset.recordingNote, event.target.value);
  }
  function keydown(event) {
    event.stopPropagation();
    if (q("dialog[open]")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      void close();
    }
    if (event.key === "Tab") {
      const nodes = Array.from(
        host.querySelectorAll(
          "button:not(:disabled),input:not(:disabled),summary,audio",
        ),
      ).filter((el) => el.getClientRects().length);
      if (event.shiftKey && document.activeElement === nodes[0]) {
        event.preventDefault();
        /** @type {HTMLElement} */ (nodes.at(-1))?.focus();
      } else if (!event.shiftKey && document.activeElement === nodes.at(-1)) {
        event.preventDefault();
        /** @type {HTMLElement} */ (nodes[0])?.focus();
      }
    }
  }
  host.addEventListener("click", click);
  host.addEventListener("input", input);
  host.addEventListener("keydown", keydown);
  unsubscribe = session.subscribe(update);
  activeClose = close;
  if (failed) draftFailure();
  update();
  /** @type {HTMLElement} */ (q(".voice-overlay")).focus();
}
