import { validateProject, today } from "./task-schema.mjs";
import {
  readAssertions,
  writeAssertions,
  replaceOutcomeText,
} from "./stewardship-model.mjs";
/** @param {import('./types.mjs').Project} project */
export function taskFromFields(project, fields, id, people = []) {
  const old = project.tasks.find((task) => task.id === id);
  const task = {
    ...(old || {}),
    ...fields,
    id,
    weekStart: Number(fields.weekStart),
    weekEnd: Number(fields.weekEnd),
    accepted: fields.accepted === "true",
    updatedAt: new Date().toISOString(),
  };
  task.title = String(fields.title || fields.titleEn || "").trim();
  task.completed = String(fields.completed || "");
  task.evidence = String(fields.evidence || "");
  task.outcomes = replaceOutcomeText(
    old?.outcomes || "",
    String(fields.outcomes || ""),
  );
  const person = people.find((p) => p.id === fields.assigneeId && p.active);
  if (fields.assigneeId === "__historic__" && old?.assignee) {
    task.assignee = old.assignee;
    if (old.assigneeId === undefined) delete task.assigneeId;
    else task.assigneeId = old.assigneeId;
  } else if (person) {
    task.assignee = person.displayName;
    task.assigneeId = person.id;
  } else if (!fields.assigneeId) {
    task.assignee = "";
    task.assigneeId = "";
  } else if (fields.assigneeId !== old?.assigneeId)
    throw Error("Choose an active person.");
  for (const key of [
    "owner",
    "collaborators",
    "action",
    "deliverable",
    "dependency",
    "next",
    "due",
  ])
    task[key] = String(task[key] || "");
  task.status = String(task.status || "未开始");
  task.priority = String(task.priority || "P1");
  const next = {
    ...project,
    tasks: old
      ? project.tasks.map((t) => (t.id === id ? task : t))
      : [...project.tasks, task],
  };
  return validateProject(next);
}
export function nextTaskId(tasks) {
  return (
    "WU-" +
    String(
      Math.max(0, ...tasks.map((t) => Number(t.id.replace("WU-", "")) || 0)) +
        1,
    ).padStart(2, "0")
  );
}
export function changeAssertion(project, taskId, assertionId, change) {
  const task = project.tasks.find((t) => t.id === taskId);
  if (!task) throw Error("Task not found.");
  const parsed = readAssertions(task.outcomes || "");
  if (!parsed.assertions.some((a) => a.id === assertionId))
    throw Error("Fact not found.");
  const assertions = parsed.assertions.map((a) =>
    a.id === assertionId
      ? { ...a, ...change, updatedAt: new Date().toISOString() }
      : a,
  );
  return validateProject({
    ...project,
    tasks: project.tasks.map((t) =>
      t.id === taskId
        ? { ...t, outcomes: writeAssertions(parsed.text, assertions) }
        : t,
    ),
  });
}
export function addAssertion(project, taskId, text, source, note) {
  const task = project.tasks.find((t) => t.id === taskId);
  if (!task || !text.trim()) throw Error("A task and fact text are required.");
  const parsed = readAssertions(task.outcomes || "");
  const assertion = {
    id: crypto.randomUUID(),
    text: text.trim(),
    source: source.trim(),
    note: note.trim(),
    status: "unverified",
    updatedAt: new Date().toISOString(),
  };
  return validateProject({
    ...project,
    tasks: project.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            outcomes: writeAssertions(parsed.text, [
              ...parsed.assertions,
              assertion,
            ]),
          }
        : t,
    ),
  });
}
export function mergeAssertions(project, taskId, incoming = []) {
  const task = project.tasks.find((t) => t.id === taskId);
  if (!task) throw Error("Task not found.");
  const parsed = readAssertions(task.outcomes || "");
  const existing = [...parsed.assertions];
  const seenRefs = new Set();
  for (const item of existing) {
    const match = String(item.source || "").match(/\bphoto:[a-zA-Z0-9_-]{1,64}\b/);
    if (match) seenRefs.add(match[0]);
    seenRefs.add(String(item.text || "").trim());
  }
  const nextAssertions = [...existing];
  let added = 0,
    skipped = 0,
    truncated = 0;
  for (const row of incoming) {
    if (!row || row.sensitivity === "sealed") {
      skipped++;
      continue;
    }
    const text = String(row.text || "").trim();
    const source = String(row.source || "").trim();
    const ref = String(row.evidenceRef || "").trim();
    if (!text || (ref && seenRefs.has(ref)) || seenRefs.has(text)) {
      skipped++;
      continue;
    }
    const candidate = {
      id: crypto.randomUUID(),
      text,
      source,
      note: String(row.note || "").trim(),
      status: ["unverified", "confirmed", "conflict"].includes(row.status)
        ? row.status
        : "unverified",
      updatedAt: new Date().toISOString(),
    };
    try {
      writeAssertions(parsed.text, [...nextAssertions, candidate]);
      nextAssertions.push(candidate);
      if (ref) seenRefs.add(ref);
      seenRefs.add(text);
      added++;
    } catch {
      truncated++;
    }
  }
  if (!added) return { project, added: 0, skipped, truncated };
  const nextProject = validateProject({
    ...project,
    tasks: project.tasks.map((t) =>
      t.id === taskId
        ? { ...t, outcomes: writeAssertions(parsed.text, nextAssertions) }
        : t,
    ),
  });
  return { project: nextProject, added, skipped, truncated };
}
