import {
  configureWorkspace,
  workspaceTask,
} from "../../dfplan/src/domain/workspace.mjs";
const config = {
  taskPrefix: process.env.DFPLAN_TASK_PREFIX || "TK",
  guestDisplayName: process.env.DFPLAN_GUEST_NAME || "Guest",
};
export function projectKey() {
  if (!/^[a-z0-9-]{1,60}$/.test(process.env.DFPLAN_PROJECT_KEY || ""))
    throw Error(
      "Set DFPLAN_PROJECT_KEY to the existing Firestore project document ID",
    );
  return process.env.DFPLAN_PROJECT_KEY;
}
export function configuredSeed(tasks) {
  configureWorkspace(config);
  return tasks.map(workspaceTask);
}
export const guestName = config.guestDisplayName;

// Admin SDK only. An existing configuration is never overwritten.
export async function ensureWorkspace(db) {
  const key = projectKey(),
    ref = db.doc("dfplanConfig/workspace");
  const data = {
    ...config,
    projectKey: key,
    albumPeople: JSON.parse(process.env.DFPLAN_ALBUM_PEOPLE_JSON || "{}"),
  };
  configureWorkspace(data);
  if (
    !data.albumPeople ||
    Array.isArray(data.albumPeople) ||
    typeof data.albumPeople !== "object" ||
    Object.values(data.albumPeople).some(
      (id) => typeof id !== "string" || !id,
    ) ||
    guestName.length > 120
  )
    throw Error("Invalid private workspace configuration");
  await db.runTransaction(async (tx) => {
    const row = await tx.get(ref);
    if (row.exists) {
      if (
        row.data().projectKey !== key ||
        row.data().taskPrefix !== data.taskPrefix
      )
        throw Error("Workspace differs from deployment settings");
      return;
    }
    const project = db.doc("dfplanProjects/" + key);
    const existing = await tx.get(project);
    if (
      existing.exists &&
      !(await tx.get(project.collection("tasks").doc(data.taskPrefix + "-01")))
        .exists
    )
      throw Error("Check DFPLAN_TASK_PREFIX against existing project tasks");
    if (
      !existing.exists &&
      !(await tx.get(db.collection("dfplanProjects").limit(1))).empty
    )
      throw Error("Another project already exists. Verify DFPLAN_PROJECT_KEY");
    tx.create(ref, data);
  });
}
