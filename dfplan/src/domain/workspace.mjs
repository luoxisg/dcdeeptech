export let workspaceId = "dfplan";
let prefix = "TK",
  aliases = new Map();
export function configureWorkspace({
  projectKey = "dfplan",
  taskPrefix = "TK",
  albumPeople = {},
} = {}) {
  if (!/^[a-zA-Z0-9_]{1,40}$/.test(taskPrefix)) throw Error("dfplan/config");
  workspaceId = projectKey;
  prefix = taskPrefix;
  aliases = new Map(
    Object.entries(albumPeople).map(([name, id]) => [
      name.trim().toLowerCase(),
      id,
    ]),
  );
}
export const albumPerson = (name) => aliases.get(name.trim().toLowerCase());
export const taskCode = (n) => prefix + "-" + String(n).padStart(2, "0");
export const workspaceTask = (task) =>
  Object.fromEntries(
    Object.entries(task).map(([k, v]) => [
      k,
      typeof v === "string" ? v.replaceAll("TK-", prefix + "-") : v,
    ]),
  );
