import {userMessage} from "./messages.mjs";
import {configureWorkspace} from "../domain/workspace.mjs";
import { store } from "./store.mjs";
import { setStoragePort, getStoragePort } from "./actions.mjs";
const routes = new Set([
  "handover",
  "overview",
  "board",
  "list",
  "timeline",
  "history",
  "dashboard",
  "people",
  "security",
  "interview",
  "facts",
  "digitization",
]);
/** Storage and cloud factories are injected; application code never imports UI. */
export async function startApplication(env, factories) {
  const demo = env.url.searchParams.get("demo") === "1",
    mode = demo ? "demo" : factories.cloudEnabled ? "formal" : "local";
  const preferences = factories.local(env.storage, demo);
  const language =
    env.url.searchParams.get("lang") === "en"
      ? "en"
      : env.url.searchParams.get("lang") === "zh"
        ? "zh"
        : preferences.readPreference("deepfamily.dfplan.language", "zh") ===
            "en"
          ? "en"
          : "zh";
  const hash = env.url.hash.slice(1),
    view = routes.has(hash) ? hash : "overview";
  store.update({
    mode,
    language,
    elder:
      preferences.readPreference("deepfamily.dfplan.largeText", "true") !==
      "false",
    view,
    demoGuest: demo && env.url.searchParams.get("role") === "guest",
    session: { phase: mode === "formal" ? "connecting" : "local" },
  });
  if (mode !== "formal") {
    setStoragePort(preferences);
    try {
      const project = await preferences.load();
      const prior=project.tasks.find(t=>/^[A-Za-z0-9_]{1,40}-01$/.test(t.id));
      configureWorkspace(prior?{taskPrefix:prior.id.slice(0,-3)}:{});
      store.update({ project, ready: true });
    } catch (error) {
      store.update({
        ready: false,
        error:
          language === "en"
            ? "Saved records could not be read. Export them before importing a valid backup."
            : "无法读取原有记录。请先导出原记录，再导入有效备份。",
      });
    }
    try {
      store.update({
        people: await preferences.loadPeople(),
        peopleReady: true,
      });
    } catch (error) {
      store.update({ peopleError: userMessage(error) });
    }
    return;
  }
  setStoragePort(null);
  try {
    const port = await factories.cloud(
      {
        invitation: env.invitation,
        getRevision: () => store.getState().revision,
        onSession(session) {
          if (session.phase !== "ready")
            store.update({
              session,
              ready: false,
              project: { startDate: "", tasks: [], history: [] },
              people: [],
              dialog: null,
              accountData: null,
              pricing: {
                ready: false,
                loading: false,
                record: null,
                draft: null,
                error: "",
              },
            });
          else store.update({ session });
        },
        onProject(data) {
          store.update({
            project: data.project,
            revision: data.revision, taskVersions:data.taskVersions,moreHistory:data.moreHistory,
            ready: true,
            session: { ...store.getState().session, phase: "ready" },
            error: "",
          });
        },
        onError(error) {
          if(error.code==="dfplan/not-initialized"){store.update({ready:false,session:{...store.getState().session,phase:"not-initialized"}});return}
          store.update({ error: userMessage(error) });
        },
        onPeople(people) {
          store.update({ people, peopleReady: true, peopleError: "" });
        },
        onPeopleError(error) {
          store.update({
            peopleReady: false,
            peopleError: userMessage(error),
          });
        },
      },
      preferences,
    );
    setStoragePort(port);
    store.update({});
  } catch (error) {
    store.update({
      ready: false,
      session: { phase: "error" },
      error: userMessage(error),
    });
  }
}
export async function receiveStorageEvent(key) {
  const state = store.getState(),
    port = getStoragePort();
  if (state.mode !== "formal" && port && key === port.key) {
    try {
      store.update({
        project: await port.load(),
        people: await port.loadPeople(),
      });
    } catch (error) {
      store.update({ error: userMessage(error) });
    }
  }
}
