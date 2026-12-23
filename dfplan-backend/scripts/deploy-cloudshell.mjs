import { projectKey,ensureWorkspace } from "./workspace.mjs";
// Run in the user's own Google Cloud Shell. Credentials stay inside that session.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { Firestore, FieldValue, Timestamp } from "@google-cloud/firestore";
import { GoogleAuth, OAuth2Client } from "google-auth-library";
import {
  getAuthenticatedEmail,
  validateInputs,
  renderRules,
  createRulesApi,
  deployRules,
  inspectOwner,
  initializeRecords,
  enableAnonymousAuth,
  createGuestInvitation,
  parseAssigneeUpdates,
  mergeAssignees,
  syncPeopleFromTasks,
  grantPeopleInvitation,
  parseInitialPeople,
  verifyPeopleInitialization,
} from "./deploy-core.mjs";
const args = process.argv.slice(2);
function option(name) {
  const i = args.indexOf(name);
  return i < 0 ? "" : args[i + 1] || "";
}
function gcloud(...args) {
  return execFileSync("gcloud", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}
async function main() {
  // Parse private input before any deployment writes. Names are never stored in source.
  if (args.includes("--assignees-json") && args.includes("--assignees-file"))
    throw Error("Use either --assignees-file or --assignees-json.");
  const assignments = args.includes("--assignees-file")
    ? parseAssigneeUpdates(await readFile(option("--assignees-file"), "utf8"))
    : args.includes("--assignees-json")
      ? parseAssigneeUpdates(option("--assignees-json"))
      : null;
  const initialPeople = args.includes("--people-file")
    ? parseInitialPeople(await readFile(option("--people-file"), "utf8")) : [];
  if (initialPeople.length && !assignments)
    throw Error("--people-file requires --assignees-file or --assignees-json.");
  const inviteId = args.includes("--people-invite-file")
    ? (await readFile(option("--people-invite-file"), "utf8")).trim()
    : null;
  if (inviteId !== null && !/^[A-Za-z0-9_-]{43}$/.test(inviteId))
    throw Error("Invalid invitation ID file.");
  if (!process.env.CLOUD_SHELL)
    console.log(
      "Use your own authorized Google Cloud Shell account for this command.",
    );
  // This first token request triggers Cloud Shell's native authorization dialog.
  const getAccessToken = async () => gcloud("auth", "print-access-token");
  const activeAccount = await getAuthenticatedEmail({ getAccessToken });
  const settings = validateInputs({
    projectId: option("--project"),
    ownerEmail: option("--owner-email"),
    displayName: option("--display-name") || "owner",
    activeAccount,
  });
  const { projectId, email, displayName } = settings;
  const configSource = await readFile(
    new URL("../../dfplan/src/adapters/backend-config.mjs", import.meta.url),
    "utf8",
  );
  const { backendConfig } = await import(
    "data:text/javascript," + encodeURIComponent(configSource)
  );
  if (projectId !== backendConfig.firebase.projectId)
    throw Error(
      "The requested project does not match DFplan web configuration.",
    );
  if (process.env.FIRESTORE_EMULATOR_HOST)
    throw Error("Unset FIRESTORE_EMULATOR_HOST before deploying production.");
  console.log(
    `Deploying DFplan to ${projectId} for the selected administrator. Existing project records will be preserved.`,
  );
  const response = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)`,
    {
      headers: {
        Authorization: "Bearer " + (await getAccessToken()),
        "x-goog-user-project": projectId,
      },
      signal: AbortSignal.timeout(45000),
    },
  );
  if (!response.ok)
    throw Error(
      `Cannot access the existing Firestore database (${response.status}). Authorize Cloud Shell for this project and retry.`,
    );
  const database = await response.json();
  if (
    database.locationId !== "asia-southeast1" ||
    database.type !== "FIRESTORE_NATIVE"
  )
    throw Error(
      "The database is not the expected Singapore native database. No changes made.",
    );
  const accountClient = new OAuth2Client();
  accountClient.quotaProjectId = projectId;
  accountClient.refreshHandler = async () => ({
    access_token: await getAccessToken(),
    expiry_date: Date.now() + 240000,
  });
  accountClient.setCredentials(await accountClient.refreshHandler());
  const db = new Firestore({
    projectId,
    auth: new GoogleAuth({
      projectId,
      quotaProjectId: projectId,
      authClient: accountClient,
    }),
  });
  try {
    await inspectOwner(db, email);
    await ensureWorkspace(db);
    const initialDirectory = initialPeople.length
      ? await db.collection(`dfplanProjects/${projectKey()}/people`).get() : null;
    const template = await readFile(
        new URL("../firestore.rules", import.meta.url),
        "utf8",
      ),
      source = renderRules(template, email);
    // Firebase Rules is a free management API. No billing or paid products are enabled.
    gcloud(
      "services",
      "enable",
      "firebaserules.googleapis.com",
      "--project",
      projectId,
      "--quiet",
    );
    const policy = await deployRules(
      createRulesApi({ projectId, getAccessToken }),
      projectId,
      source,
    );
    console.log("Security rules verified: " + policy.sha256.slice(0, 16));
    if (args.includes("--enable-guest")) {
      await enableAnonymousAuth({ projectId, getAccessToken });
      console.log(
        "Guest passwordless authentication enabled. Google sign-in preserved.",
      );
    }
    const taskSource = await readFile(
      new URL("../../dfplan/src/domain/seed-tasks.mjs", import.meta.url),
      "utf8",
    );
    const { seedTasks } = await import(
      "data:text/javascript," + encodeURIComponent(taskSource)
    );
    const initialized = await initializeRecords(db, {
      email,
      displayName,
      seedTasks,
      serverTimestamp: () => FieldValue.serverTimestamp(),
    });
    const assignmentUpdate = assignments
      ? await mergeAssignees(db, {
          assignments,
          initialPeople,
          email,
          serverTimestamp: () => FieldValue.serverTimestamp(),
        })
      : null;
    if (inviteId !== null) {
      await grantPeopleInvitation(db, {
        inviteId, email, serverTimestamp: () => FieldValue.serverTimestamp(),
      });
      console.log("DFPLAN_PEOPLE_INVITATION_READY");
    }
    const peopleUpdate =
      args.includes("--sync-people") || assignments
        ? await syncPeopleFromTasks(db, {
            email,
            serverTimestamp: () => FieldValue.serverTimestamp(),
          })
        : null;
    const directoryVerification = initialPeople.length
      ? await verifyPeopleInitialization(db, {
          assignments, initialPeople, inviteId,
          requireExactPeople: initialDirectory.size === 0,
        }) : null;
    const [owner, project, tasks] = await Promise.all([
      db.doc("dfplanAdmins/" + email).get(),
      db.doc(`dfplanProjects/${projectKey()}`).get(),
      db.collection(`dfplanProjects/${projectKey()}/tasks`).get(),
    ]);
    if (
      !owner.exists ||
      owner.data().role !== "owner" ||
      owner.data().active !== true ||
      !project.exists
    )
      throw Error(
        "Backend verification failed. Do not enable the web cloud switch yet.",
      );
    console.log(
      JSON.stringify(
        {
          status: "DFPLAN_BACKEND_READY",
          projectId,
          administrator: owner.data().displayName,
          ownerActive: true,
          taskCount: tasks.size,
          revision: project.data().revision,
          ...initialized,
          ...(assignmentUpdate ? { assignmentUpdate } : {}),
          ...(peopleUpdate ? { peopleUpdate } : {}),
          ...(directoryVerification ? { directoryVerification } : {}),
        },
        null,
        2,
      ),
    );
    if (assignmentUpdate) console.log("DFPLAN_ASSIGNEES_UPDATED");
    if (peopleUpdate) console.log("DFPLAN_PEOPLE_READY");
    if (directoryVerification) console.log("DFPLAN_DIRECTORY_VERIFIED");
    if (args.includes("--enable-guest")) {
      const link = await createGuestInvitation(db, {
        serverTimestamp: () => FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + 6 * 86400000),
      });
      console.log("GUEST_LINK_READY");
      console.log(
        "以下专属链接请只发给 Guest，无需发到聊天。须在6天内首次启用：",
      );
      console.log(link);
    } else
      console.log(
        "后端已部署并验证。网站现已支持 Google 管理员登录和云端保存。",
      );
  } finally {
    await db.terminate();
  }
}
main().catch((error) => {
  console.error("部署未完成：" + error.message);
  process.exitCode = 1;
});
