# DeepFamily / DFplan

口述访谈提供真实录音、回放、可选转写和本机草稿恢复。正式工作台在授权后加载项目配置。

Live entry: https://dcdeeptech.com/dfplan/ · isolated demo: https://dcdeeptech.com/dfplan/?demo=1

Development uses native modules. Pages ships a bundled app with content-hashed JavaScript, CSS, worker and SVG files.

## Architecture and maintenance

- `index.html`: import map owns every source module's cache version. Its inline module imports the mapped `src/app.mjs`. Update the map's versions together when publishing changes; source imports never contain version queries.
- `src/domain`: pure schema, seed tasks, assertion metadata, estimator math, translations and export logic. Imports directly in Node 22 without browser globals.
- `src/application`: unidirectional store, declarative command registry, injected storage contract and application commands. No UI dependency.
- `src/adapters`: existing LocalStorage behavior and Firebase client, including an isolated hash invitation parser. Tokens are consumed before navigation, scrubbed from the URL and never persisted by the UI.
- `src/ui`: escaped HTML templates, four independent region mounts, lazy views/dialogs. Forms are preserved during background state updates; explicit `raw()` is reserved for program-owned markup.
- `styles`: ordered CSS layers, token-based standard/elder scaling; no override chains or `!important`. No bundler, frontend dependencies or build output.

At widths below 768px, five thumb-zone tabs provide Overview, Tasks, Fact Verification, Digitization and Oral history. The 56px single-line header shows the seal/current page, Aa and More. More contains Dashboard, People, Security and History, with language/account/access status at its top; task board/list/timeline stay inside Tasks. Desktop retains a separate primary navigation row. The digitization summary flows with the page and updates selected-line count and the unit-rate total without replacing focused quantity inputs. The recorder shows only a consent-gated Start recording action while idle, then switches to process controls while recording. Scroll positions are remembered per view. Standard controls have a 48px minimum target; elder mode uses 54px targets and 20px body text. Task lists and twelve capture lines reflow into cards. Dialogs use swipe-dismiss handles, sticky actions and `visualViewport` keyboard avoidance.

## Data and permissions

`?demo=1` uses separate project/people keys and never imports the Firebase SDK or accesses live records. Its five generic people are fictional examples. Guest preview affects only that demo directory and never grants live access or pricing permissions. The signed-out live site exposes no family project data. Local-only mode is selected only if the existing backend configuration is disabled.

The twelve capture lines aggregate into the **existing six administrator-managed rate keys**; they introduce no new Firestore fields. Oral-history audio means digitization, not interviewing/transcription. Exact rate estimates and reference package budgets are labeled separately. Internal cost, margin and FX analysis are not included in the public estimator. Existing guest, owner/admin and pricing permissions are unchanged.

Fact verification is an optional, versioned metadata block inside the existing `outcomes` text field, appended only after an explicit save:

```text
Existing free-text outcomes are retained here.

[DeepFamily assertions v1]
{"version":1,"assertions":[...]}
```

Unknown/malformed metadata remains untouched text. Confirm/review/note actions preserve original task status and acceptance. Editor changes preserve assertion metadata. The existing 12,000-character field limit is enforced without truncation; JSON/CSV retain the entire string and sources. This is planning metadata, not a replacement for independent review or original archive files. No automatic cloud migration or production initialization runs on page load.

Cloud history is read in pages of 50. JSON backups request all pages. Each changed task is checked against its own stored revision in a transaction. Project revisions order the audit log.

## Run and verify

```sh
python3 -m http.server 8080
# http://localhost:8080/dfplan/?demo=1
node scripts/dfplan/check-model.mjs
node scripts/dfplan/native-architecture.test.mjs
npx tsc --allowJs --checkJs --noEmit dfplan/src/**/*.mjs
# Include entry and deeper lazy modules as well:
npx tsc --allowJs --checkJs --noEmit dfplan/src/app.mjs dfplan/src/**/*.mjs dfplan/src/ui/views/*.mjs dfplan/src/ui/dialogs/*.mjs
node scripts/dfplan/check-mobile.mjs
```

TypeScript and Playwright are **QA-only tools**, not app dependencies. The browser check accepts `PLAYWRIGHT_MODULE` (external Playwright installation) and `CHROMIUM_PATH` (browser executable). It tests both 375x812 and 390x844, EN/ZH, 48/54px targets, overflow, scroll memory, preserved input focus, simulated visualViewport keyboard resizing, facts, exports and demo/live isolation. Keyboard checks are automated simulation; they do not certify a physical Samsung keyboard/browser combination.

Pages verifies tracked inputs, builds the allowlisted DFplan modules with esbuild, then audits the generated files and hashes in the uploaded archive.

## Oral-history module / 口述访谈

The microphone tab, overview and interview task use one recorder. Confirm consent before recording. Audio chunks are saved in IndexedDB per browser profile and account, with separate local and demo scopes. Opening the recorder restores completed recordings and attempts to reconstruct interrupted clips. Browser eviction, quota failures and missing media container trailers can prevent recovery. Download important clips separately. Reset clears the current scope. Anyone using the same demo profile can access its drafts. Imported audio stays in memory.

## Free live speech-to-text / 免费实时语音转文字

In **Oral history**, check **Enable free live transcription** before starting a new recording, and select Mandarin (`zh-CN`) or Singapore English (`en-SG`). There is no application API key, paid transcription API or Firebase upload. Recognition is provided by the browser, so support, availability, accuracy and limits depend on the browser/provider/network. Android Chrome is a suggested option, not a universal guarantee. This is not a promise of offline or Singapore-only processing: the browser may send speech to its service and process it abroad. Leave the separate opt-in off for sensitive recordings. The setting is session-local and clears on reset/sign-out.

The Web Speech API handles **live microphone input**, not existing audio files. Saved clips are not uploaded by this live-recognition option. Use the separate on-device Whisper action below to transcribe saved audio. The current audio recording continues if recognition is unsupported, denied or fails. No mocked transcript or story script is substituted in the application. The previous configured local Whisper/AI option is separate and unchanged.

Interim text is revised in place. Pause/mute abort recognition; resume starts a fresh recognition attempt without losing prior words. Stop waits up to 1.5 seconds for final words, then keeps an explicitly partial result so provider failure cannot indefinitely block saving the audio. Silent reconnection retries and per-clip text length are bounded. Late events after pause/reset/logout cannot resurrect private text or attach to a later clip.

Each clip retains its original machine transcript plus an editable reviewed transcript and separate manual notes. TXT export includes the machine original after edits and marks uncertainty/incompleteness. All text remains unverified and never automatically changes task acceptance, assertions or family archives. Export audio and TXT separately before refreshing.

`node scripts/dfplan/transcription.test.mjs` covers revisions, pause/resume, final-result timing, error/timeout, bounded restarts, cancellation and text limits. Mobile QA combines real synthetic MediaRecorder audio with a **mocked SpeechRecognition provider** to exercise UI wiring, language selection, edits/exports, provider failures and unsupported fallback without sending test speech to a third party. Provider recognition quality and availability still require an actual supported device/network test; synthetic QA does not certify recognition accuracy.


### Saved-audio transcription on this device (free, optional)

If browser live recognition returns no text, the review sheet now says so explicitly and shows the recorded provider failure when available. Empty text is not labeled as a received partial transcript.

In Oral history, open playback and choose **Transcribe this clip on this device**. To recover a previous recording, use **Import a saved recording** (WebM, WAV, M4A/MP4, Ogg, MP3 or AAC), select Mandarin or English in the review sheet, then click the transcription button. Each clip must be at most 5 minutes and 12 MiB. Decoding support depends on the browser.

The first explicit action downloads approximately 70–100 MB of public runtime/model assets from jsDelivr and Hugging Face. No assets are fetched merely by opening the app/recorder. The optional native-ESM runtime is pinned to Transformers.js 3.8.1 in the import map; Whisper tiny q8 is pinned to revision `ff4177021cc41f7db950912b73ea4fdf7d01d8e7`. WASM inference runs in a dedicated worker with one thread, including browsers without cross-origin isolation. Audio is decoded/downmixed to 16 kHz locally and transferred to the worker, never uploaded. The worker rejects non-GET/HEAD fetches. Public model files may remain in browser cache; private audio/text is not persisted there. A network connection is needed for the initial download, and a cache hit is not guaranteed.

Progress, cancellation and failure are visible. Closing playback/recorder, resetting, signing out or hiding/unloading the page cancels processing; cancelling retains existing clips, while reset/sign-out clears session material as before. Existing manually edited text is never overwritten; reimport the source audio if a new machine pass is needed. Download audio and TXT before refreshing. Tiny-model accuracy, dialect support and phone speed vary; results are unverified, not factual acceptance. No API key, paid inference service, Firebase change or family-record write is involved.

Verification: `node scripts/dfplan/local-asr.test.mjs` covers PCM preparation, import validation, real-error labels, cancellation/stale completion and protection of audio/notes/manual edits. The optional `check-local-asr-browser.mjs` performs **actual inference**, separate from mocked live-recognition wiring tests:

```bash
ASR_FIXTURE=/path/to/public-speech.webm ASR_EXPECT='expected words' node scripts/dfplan/check-local-asr-browser.mjs
```

Set `PLAYWRIGHT_MODULE`/`CHROMIUM_PATH` for an external QA installation if needed. This network/model-download test is deliberately not part of ordinary CI. Tested public Mandarin speech from the public [ModelScope ASR example](https://isv-data.oss-cn-hangzhou.aliyuncs.com/ics/MaaS/ASR/test_audio/asr_example.wav), transcoded to WebM returned “每天都要快乐哦”; 375×812 and 390×844 UI checks cover real inference, populated editable text, TXT export, no audio upload, no project write and 48/54 px controls. The public [JFK English fixture](https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/jfk.wav) also produced the expected “ask not what your country can do for you” text. This does not certify a physical Samsung device or any private recording.

## Phase 1 Data Output / 数采输出

`#handover` describes collection outputs for a **future** DeepFamily App. Desktop has a primary Data Output button; mobile keeps five bottom tabs and places a highlighted download entry at the top of More. No family-tree renderer, ebook, memorial preview or App is implemented. The manifest, guide and oral drafts carry the bilingual statement that this bundle is not formal acceptance, legal title or a trust instrument.

This is the requested **pre-Prompt-2 compatibility mode**, not a new account/ACL system: no `access-control.mjs`, memberships, Firebase rules or `sealed` schema migration is created. Domain builders default optional `role` to owner; missing sensitivity defaults to family and aliases to `[]`. Browser commands derive scope from loaded identity, ignoring a requested payload role: existing owner → owner, admin/editor → editor, unknown formal membership → restricted vendor. Demo/local mode simulates owner. The elder branch is forward-compatible filtering, requires an explicit subject/person link, and does not assume the logged-in user is the narrator. Export filters do not replace server access control or grant any new website access.

Owner must opt in to sealed originals; editors always redact them. Sealed task assertions are parsed before export and related task content is masked. When sealed data exists, default history text is conservatively redacted to avoid leaking old copies of a sealed assertion. Vendor output has only the static catalogue/numeric planning inventory and TK-02/TK-03 status/planned weeks, plus the scoped guide/manifest; it has no family identities, evidence, assertions, oral histories or audit originals. Unknown priorities/locations remain `not_assessed`/null; planning quantities are not completed captures or asset values. Standard exports stop if the directory has not loaded successfully.

The assembler reads already loaded state and session-local real recordings. It never fetches new family records for export. Current page transcripts, reviewed text, raw machine text, notes and available entities can be exported; audio/video bytes and blob URLs are excluded. Recording consent is retained per new clip and grants no publication or AI right. Imported audio has no inferred consent. Empty content gets an explanatory index, never invented words. Scripted examples are included only in demo mode and labeled as examples. Reloading clears session recordings as before; save audio separately.

ZIP uses native Store headers, UTF-8 names, CRC32 and a central directory, with no library/CDN. Every payload is hashed with native SHA-256 before packaging; the manifest excludes its own hash. Unavailable hashing is marked null/UNAVAILABLE, not presented as verification. ZIP/JSON/MD are unencrypted: keep them on encrypted media. JSON combines the same role-filtered `{path, content}` file strings, preserving the exact hashed bytes; it is not the legacy planning-backup import format. MD downloads the bilingual guide (self-linked drafts only for an elder). Explicit export requests append an audit entry through a command and an existing-schema project/history revision transaction after requesting the browser download. The cloud audit-only method bypasses ordinary no-op task-save suppression and writes no task documents. Tasks/status/acceptance remain unchanged. The new request appears in subsequent snapshots; a browser request is not proof of disk delivery. A failed audit is shown separately.

Checks: `node --test tests/handover-export.test.mjs`, `node scripts/dfplan/check-model.mjs`, type checking, native-module/import-map checks and `node scripts/dfplan/check-mobile.mjs`. Handover browser QA downloads and inspects real ZIP/JSON/MD in isolated demo mode, verifies SHA-256, owner opt-in/default redaction, audit entries, bilingual layout and unchanged tasks. No production export or family-data inspection is part of QA.
