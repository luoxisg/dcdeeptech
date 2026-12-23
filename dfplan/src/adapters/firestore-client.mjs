import { configureWorkspace, workspaceTask } from "../domain/workspace.mjs";
import { consumeInviteToken } from "./invite-token.mjs";
import { validateUnitRates } from "../domain/unit-pricing.mjs";
import {
  normalizePersonName,
  personId,
  validatePersonName,
} from "../domain/people-model.mjs";
import { seedTasks } from "../domain/seed-tasks.mjs";
import { backendConfig } from "./backend-config.mjs";
import {
  validateProject,
  taskStorageFields as taskFields,
} from "../domain/task-schema.mjs";

export const cloudEnabled = backendConfig.enabled === true;
const codeError = (code) => Object.assign(new Error(code), { code });
const cleanTask = (task, preserveEmptyAssignee = true) =>
  Object.fromEntries(
    taskFields
      .filter(
        (k) =>
          task[k] !== undefined &&
          (k !== "assignee" || task[k] !== "" || preserveEmptyAssignee),
      )
      .map((k) => [k, task[k]]),
  );

export async function connectBackend(
  onSession,
  onProject,
  onError,
  onPeople = null,
  onPeopleError = (_error) => {},
  suppliedInvitation = null,
) {
  if (!cloudEnabled) return null;
  const invitation =
    suppliedInvitation || consumeInviteToken(location, window.history);
  let pendingToken = invitation.token,
    redeeming = false;
  if (invitation.invalid) throw codeError("dfplan/link-invalid");
  const config = backendConfig.firebase;
  if (
    !config.apiKey ||
    !config.authDomain ||
    !config.projectId ||
    !config.appId
  )
    throw codeError("dfplan/config");
  const version = "13.3.0",
    base = `https://www.gstatic.com/firebasejs/${version}/`;
  const [appSdk, authSdk, dbSdk] = await Promise.all([
    import(base + "firebase-app.js"),
    import(base + "firebase-auth.js"),
    import(base + "firebase-firestore.js"),
  ]);
  const app = appSdk.initializeApp(config, "dfplan"),
    auth = authSdk.getAuth(app),
    db = dbSdk.initializeFirestore(app, {
      localCache: dbSdk.memoryLocalCache(),
    });
  await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
  const admins = dbSdk.collection(db, "dfplanAdmins");
  let projectRef, tasks, history, workspace;
  async function configure(user, myEpoch) {
    const row = await dbSdk.getDocFromServer(
      dbSdk.doc(db, "dfplanConfig", "workspace"),
    );
    if (myEpoch !== epoch || user.uid !== auth.currentUser?.uid) return false;
    const data = row.exists() && row.data();
    if (
      !data ||
      !/^[a-z0-9-]{1,60}$/.test(data.projectKey || "") ||
      !data.taskPrefix
    )
      throw codeError("dfplan/config");
    configureWorkspace(data);
    workspace = data;
    projectRef = dbSdk.doc(db, "dfplanProjects", workspace.projectKey);
    tasks = dbSdk.collection(projectRef, "tasks");
    history = dbSdk.collection(projectRef, "history");
    return true;
  }
  let member = null,
    guestPeopleAllowed = false,
    stopAdmin = () => {},
    stopProject = () => {},
    stopLink = () => {},
    stopPeople = () => {},
    epoch = 0,
    last = null;
  const pageSize = 50;
  let versions = new Map(),
    pageCursor = null,
    events = new Map(),
    more = false,
    projectData,
    taskRows;
  function addEvents(rows) {
    for (const d of rows) {
      const e = d.data();
      events.set(d.id, {
        id: d.id,
        at: e.createdAt.toDate().toISOString(),
        actor: e.actor,
        text: e.text,
        textEn: e.textEn,
      });
    }
    if (
      !pageCursor ||
      (rows.length && rows.at(-1).data().revision < pageCursor.data().revision)
    ) {
      pageCursor = rows.at(-1);
      more = rows.length === pageSize;
    }
  }
  function publish() {
    if (!member || !projectData || !taskRows || !historyReady) return;
    const project = validateProject({
      startDate: projectData.startDate,
      tasks: [...taskRows.values()].sort((a, b) =>
        a.id.localeCompare(b.id, "en", { numeric: true }),
      ),
      history: [...events.values()].sort((a, b) => Number(a.id) - Number(b.id)),
    });
    last = {
      project,
      revision: projectData.revision,
      taskVersions: Object.fromEntries(versions),
      moreHistory: more,
      updatedAt: projectData.updatedAt.toDate().toISOString(),
    };
    onProject(structuredClone(last));
    return structuredClone(last);
  }
  let historyReady = false;
  function watch(user, myEpoch) {
    const listen = (ref, apply) =>
      dbSdk.onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          if (
            myEpoch !== epoch ||
            snap.metadata.fromCache ||
            snap.metadata.hasPendingWrites
          )
            return;
          try {
            apply(snap);
            publish();
          } catch (error) {
            onError(error);
          }
        },
        (error) => {
          if (myEpoch === epoch) denied(user, error);
        },
      );
    const stops = [
      listen(projectRef, (snap) => {
        if (!snap.exists()) {
          onError(codeError("dfplan/not-initialized"));
          return;
        }
        projectData = snap.data();
      }),
      listen(tasks, (snap) => {
        // A skipped local snapshot can consume docChanges. Reconcile against the server-confirmed snapshot.
        const rows = new Map(),
          nextVersions = new Map();
        for (const d of snap.docs) {
          const v = d.data().revision ?? 0;
          rows.set(
            d.id,
            versions.get(d.id) === v
              ? taskRows.get(d.id)
              : cleanTask(d.data().task),
          );
          nextVersions.set(d.id, v);
        }
        taskRows = rows;
        versions = nextVersions;
      }),
      listen(
        dbSdk.query(
          history,
          dbSdk.orderBy("revision", "desc"),
          dbSdk.limit(pageSize),
        ),
        (snap) => {
          addEvents(snap.docs);
          historyReady = true;
        },
      ),
    ];
    return () => stops.forEach((stop) => stop());
  }
  async function load() {
    if (!member || !auth.currentUser) throw codeError("dfplan/not-admin");
    const myEpoch = epoch;
    const row = await dbSdk.getDocFromServer(projectRef);
    if (epoch !== myEpoch) return;
    if (!row.exists()) throw codeError("dfplan/not-initialized");
    const current = await dbSdk.getDocsFromServer(tasks);
    if (epoch !== myEpoch) return;
    versions = new Map(current.docs.map((d) => [d.id, d.data().revision ?? 0]));
    taskRows = new Map(
      current.docs.map((d) => [d.id, cleanTask(d.data().task)]),
    );
    projectData = row.data();
    return publish();
  }
  function reset() {
    stopAdmin();
    stopProject();
    stopLink();
    stopPeople();
    stopPeople = () => {};
    stopLink = () => {};
    stopAdmin = () => {};
    stopProject = () => {};
    member = null;
    guestPeopleAllowed = false;
    last = null;
    configureWorkspace();
    workspace = null;
    versions = new Map();
    events = new Map();
    historyReady = false;
    projectData = taskRows = pageCursor = null;
    more = false;
  }
  function denied(user, error) {
    ++epoch;
    reset();
    onSession({
      phase: "denied",
      invite: !!pendingToken,
      user: {
        uid: user.uid,
        email: user.email || "",
        isGuest: user.isAnonymous,
      },
    });
    if (error) onError(error);
  }
  function useMembership(user, data, myEpoch) {
    if (
      !data?.active ||
      (user.isAnonymous
        ? data.role !== "editor" || data.projectKey !== workspace.projectKey
        : !["owner", "admin"].includes(data.role))
    ) {
      denied(user, user.isAnonymous ? codeError("dfplan/link-invalid") : null);
      return false;
    }
    const first = !member;
    member = {
      email: data.email || "",
      displayName: data.displayName,
      role: data.role,
      inviteId: data.inviteId || "",
      canManagePeople: user.isAnonymous ? guestPeopleAllowed : true,
    };
    onSession({
      phase: "ready",
      user: {
        uid: user.uid,
        email: user.email || "",
        isGuest: user.isAnonymous,
      },
      admin: { ...member },
    });
    if (first) stopProject = watch(user, myEpoch);
    if (first && onPeople)
      stopPeople = dbSdk.onSnapshot(
        dbSdk.collection(projectRef, "people"),
        { includeMetadataChanges: true },
        (snap) => {
          if (
            myEpoch !== epoch ||
            snap.metadata.fromCache ||
            snap.metadata.hasPendingWrites
          )
            return;
          onPeople(
            snap.docs
              .map((d) => ({
                id: d.id,
                displayName: d.data().displayName,
                nameKey: d.data().nameKey,
                responsibility: d.data().responsibility,
                active: d.data().active,
              }))
              .sort((a, b) => a.displayName.localeCompare(b.displayName)),
          );
        },
        (error) => {
          if (myEpoch === epoch) onPeopleError(error);
        },
      );
    return first;
  }
  async function claimLink(user, myEpoch) {
    const token = pendingToken,
      invitation = dbSdk.doc(db, "dfplanInvites", token),
      guest = dbSdk.doc(db, "dfplanGuests", user.uid);
    await dbSdk.runTransaction(db, async (tx) => {
      const [link, existing] = await Promise.all([
        tx.get(invitation),
        tx.get(guest),
      ]);
      if (myEpoch !== epoch || auth.currentUser?.uid !== user.uid)
        throw codeError("dfplan/link-invalid");
      const data = link.exists() ? link.data() : null;
      if (existing.exists()) {
        if (
          existing.data().inviteId === token &&
          data?.claimedBy === user.uid &&
          data.active &&
          existing.data().active
        )
          return;
        throw codeError("dfplan/link-invalid");
      }
      if (
        !data?.active ||
        data.claimedBy ||
        data.expiresAt.toMillis() <= Date.now() ||
        !data.projectKey ||
        data.role !== "editor"
      )
        throw codeError("dfplan/link-invalid");
      const at = dbSdk.serverTimestamp();
      tx.set(guest, {
        uid: user.uid,
        displayName: data.displayName,
        projectKey: data.projectKey,
        role: "editor",
        active: true,
        inviteId: token,
        createdAt: at,
        createdBy: user.uid,
        updatedAt: at,
        updatedBy: user.uid,
      });
      tx.update(invitation, {
        claimedBy: user.uid,
        updatedAt: at,
        updatedBy: user.uid,
      });
    });
    if (myEpoch === epoch) {
      pendingToken = "";
      redeeming = false;
    }
  }
  async function handleUser(user) {
    const myEpoch = ++epoch;
    reset();
    if (!user) {
      onSession({
        phase: pendingToken ? "invited" : "signed-out",
        invite: !!pendingToken,
      });
      return;
    }
    if (user.isAnonymous && pendingToken && !redeeming) {
      onSession({
        phase: "invited",
        invite: true,
        user: { uid: user.uid, email: "", isGuest: true },
      });
      return;
    }
    onSession({
      phase: "checking",
      user: {
        uid: user.uid,
        email: user.email || "",
        isGuest: user.isAnonymous,
      },
    });
    if (user.isAnonymous) {
      if (pendingToken && redeeming) {
        try {
          await claimLink(user, myEpoch);
        } catch (error) {
          if (myEpoch === epoch)
            denied(
              user,
              ["permission-denied", "dfplan/link-invalid"].includes(error.code)
                ? codeError("dfplan/link-invalid")
                : error,
            );
          return;
        }
      }
      if (myEpoch !== epoch) return;
      if (!(await configure(user, myEpoch))) return;
      stopAdmin = dbSdk.onSnapshot(
        dbSdk.doc(db, "dfplanGuests", user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (
            myEpoch !== epoch ||
            snap.metadata.fromCache ||
            snap.metadata.hasPendingWrites
          )
            return;
          const data = snap.exists() ? snap.data() : null;
          if (useMembership(user, data, myEpoch)) {
            stopLink = dbSdk.onSnapshot(
              dbSdk.doc(db, "dfplanInvites", data.inviteId),
              { includeMetadataChanges: true },
              (link) => {
                if (
                  myEpoch !== epoch ||
                  link.metadata.fromCache ||
                  link.metadata.hasPendingWrites
                )
                  return;
                if (
                  !link.exists() ||
                  !link.data().active ||
                  link.data().claimedBy !== user.uid
                )
                  denied(user, codeError("dfplan/link-invalid"));
                else if (
                  link.data().projectKey !== workspace.projectKey ||
                  link.data().role !== "editor"
                )
                  denied(user, codeError("dfplan/link-invalid"));
                else {
                  guestPeopleAllowed = link.data().canManagePeople === true;
                  useMembership(user, data, myEpoch);
                }
              },
              (error) => {
                if (myEpoch === epoch) denied(user, error);
              },
            );
          }
        },
        (error) => {
          if (myEpoch === epoch) denied(user, error);
        },
      );
      return;
    }
    if (
      !user.email ||
      !user.emailVerified ||
      !user.providerData.some((p) => p.providerId === "google.com")
    ) {
      denied(user);
      return;
    }
    let initialClaimAttempted = false;
    stopAdmin = dbSdk.onSnapshot(
      dbSdk.doc(admins, user.email.toLowerCase()),
      { includeMetadataChanges: true },
      async (snapshot) => {
        if (
          myEpoch !== epoch ||
          snapshot.metadata.fromCache ||
          snapshot.metadata.hasPendingWrites
        )
          return;
        if (!snapshot.exists() && !initialClaimAttempted) {
          initialClaimAttempted = true;
          const at = dbSdk.serverTimestamp(),
            address = user.email.toLowerCase();
          dbSdk
            .setDoc(dbSdk.doc(admins, address), {
              email: address,
              displayName:
                user.displayName?.slice(0, 120) || "Initial administrator",
              role: "owner",
              active: true,
              createdAt: at,
              updatedAt: at,
              createdBy: user.uid,
              updatedBy: user.uid,
            })
            .catch(() => {
              if (myEpoch === epoch && !member) denied(user);
            });
          return;
        }
        try {
          if (
            !member &&
            snapshot.exists() &&
            snapshot.data().active &&
            !(await configure(user, myEpoch))
          )
            return;
        } catch (error) {
          if (myEpoch === epoch) denied(user, error);
          return;
        }
        useMembership(
          user,
          snapshot.exists() ? snapshot.data() : null,
          myEpoch,
        );
      },
      (error) => {
        if (myEpoch === epoch) denied(user, error);
      },
    );
  }
  authSdk.onAuthStateChanged(
    auth,
    (user) => {
      handleUser(user).catch((error) => {
        if (auth.currentUser?.uid === user?.uid && user) denied(user, error);
        else onError(error);
      });
    },
    onError,
  );
  return {
    refresh: load,
    async fullHistory() {
      if (!member || !last) throw codeError("dfplan/not-admin");
      const myEpoch = epoch,
        revision = last.revision;
      const rows = [];
      let cursor;
      do {
        const page = await dbSdk.getDocsFromServer(
          dbSdk.query(
            history,
            dbSdk.orderBy("revision", "desc"),
            ...(cursor ? [dbSdk.startAfter(cursor)] : []),
            dbSdk.limit(pageSize),
          ),
        );
        if (myEpoch !== epoch || last?.revision !== revision)
          throw codeError("dfplan/conflict");
        for (const d of page.docs) {
          const e = d.data();
          rows.push({
            id: d.id,
            at: e.createdAt.toDate().toISOString(),
            actor: e.actor,
            text: e.text,
            textEn: e.textEn,
          });
        }
        cursor = page.docs.length === pageSize ? page.docs.at(-1) : null;
      } while (cursor);
      return rows.reverse();
    },
    async olderHistory() {
      if (!member || !more || !pageCursor) return;
      const myEpoch = epoch;
      const page = await dbSdk.getDocsFromServer(
        dbSdk.query(
          history,
          dbSdk.orderBy("revision", "desc"),
          dbSdk.startAfter(pageCursor),
          dbSdk.limit(pageSize),
        ),
      );
      if (myEpoch !== epoch) return;
      addEvents(page.docs);
      more = page.docs.length === pageSize;
      publish();
    },
    async getPricing() {
      const myEpoch = epoch;
      if (!member || !auth.currentUser) throw codeError("dfplan/not-admin");
      const row = await dbSdk.getDocFromServer(
        dbSdk.doc(projectRef, "settings", "digitizationPricing"),
      );
      if (epoch !== myEpoch || !member) throw codeError("dfplan/not-admin");
      if (!row.exists()) return null;
      const data = row.data();
      validateUnitRates(data.rates);
      if (
        data.currency !== "SGD" ||
        !Number.isSafeInteger(data.revision) ||
        data.revision < 1
      )
        throw codeError("dfplan/pricing-format");
      return { rates: data.rates, revision: data.revision };
    },
    async savePricing(rates, expectedRevision, reason) {
      validateUnitRates(rates);
      if (
        !member ||
        !["owner", "admin"].includes(member.role) ||
        !auth.currentUser ||
        auth.currentUser.isAnonymous
      )
        throw codeError("dfplan/not-admin");
      if (
        !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 0 ||
        typeof reason !== "string" ||
        !reason.trim() ||
        reason.length > 500
      )
        throw codeError("dfplan/pricing-format");
      const myEpoch = epoch,
        user = auth.currentUser,
        ref = dbSdk.doc(projectRef, "settings", "digitizationPricing");
      await dbSdk.runTransaction(db, async (tx) => {
        const row = await tx.get(ref);
        if (myEpoch !== epoch || auth.currentUser?.uid !== user.uid || !member)
          throw codeError("dfplan/not-admin");
        if ((row.exists() ? row.data().revision : 0) !== expectedRevision)
          throw codeError("dfplan/pricing-conflict");
        const revision = expectedRevision + 1;
        const record = {
          currency: "SGD",
          rates: { ...rates },
          revision,
          reason: reason.trim(),
          updatedAt: dbSdk.serverTimestamp(),
          updatedBy: user.uid,
        };
        tx.set(ref, record);
        tx.set(dbSdk.doc(ref, "versions", String(revision)), record);
      });
      return this.getPricing();
    },
    login() {
      const provider = new authSdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      return authSdk.signInWithPopup(auth, provider);
    },
    async loginWithLink() {
      if (!pendingToken) throw codeError("dfplan/link-invalid");
      redeeming = true;
      if (auth.currentUser?.isAnonymous) {
        const prior = await dbSdk.getDocFromServer(
          dbSdk.doc(db, "dfplanGuests", auth.currentUser.uid),
        );
        if (!prior.exists() || prior.data().inviteId === pendingToken)
          return handleUser(auth.currentUser);
      }
      if (auth.currentUser) await authSdk.signOut(auth);
      return authSdk.signInAnonymously(auth);
    },
    logout() {
      return authSdk.signOut(auth);
    },
    reload: load,
    async initialize() {
      if (!member || member.role !== "owner" || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      const uid = auth.currentUser.uid,
        email = auth.currentUser.email || "",
        actor = member.displayName,
        myEpoch = epoch;
      await dbSdk.runTransaction(db, async (transaction) => {
        const existing = await transaction.get(projectRef);
        if (existing.exists()) return;
        if (epoch !== myEpoch || member?.role !== "owner")
          throw codeError("dfplan/not-admin");
        const at = dbSdk.serverTimestamp();
        transaction.set(projectRef, {
          startDate: "",
          revision: 0,
          updatedAt: at,
          updatedBy: uid,
        });
        for (const task of seedTasks.map(workspaceTask))
          transaction.set(dbSdk.doc(tasks, task.id), {
            task: cleanTask(task, false),
            revision: 0,
            updatedAt: at,
            updatedBy: uid,
          });
        transaction.set(dbSdk.doc(history, "0"), {
          revision: 0,
          text: "初始化家族传承计划",
          textEn: "Initialized the family legacy plan",
          actor,
          actorEmail: email,
          actorUid: uid,
          createdAt: at,
        });
      });
      return;
    },
    async save(project, expectedRevision, text, textEn) {
      validateProject(project);
      if (!member || !last || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      const actor = { ...member },
        uid = auth.currentUser.uid,
        email = auth.currentUser.email || "",
        expectedTasks = new Map(versions),
        baseline = structuredClone(last.project),
        myEpoch = epoch;
      if (baseline.tasks.some((t) => !project.tasks.some((n) => n.id === t.id)))
        throw codeError("dfplan/no-delete");
      if (project.tasks.some((t) => !/^[A-Za-z0-9_-]{1,80}$/.test(t.id)))
        throw codeError("dfplan/task-id");
      const changed = project.tasks
        .map((task) => {
          const original =
            baseline.tasks.find((old) => old.id === task.id) || {};
          return cleanTask(task, Object.hasOwn(original, "assignee"));
        })
        .filter(
          (t) =>
            JSON.stringify(cleanTask(t)) !==
            JSON.stringify(
              cleanTask(baseline.tasks.find((old) => old.id === t.id) || {}),
            ),
        );
      if (!changed.length && project.startDate === baseline.startDate)
        return structuredClone(last);
      await dbSdk.runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(projectRef);
        if (!snapshot.exists()) throw codeError("dfplan/conflict");
        if (myEpoch !== epoch || !member) throw codeError("dfplan/not-admin");
        const revision = snapshot.data().revision + 1,
          updatedAt = dbSdk.serverTimestamp();
        const datesChanged = project.startDate !== baseline.startDate;
        if (datesChanged && snapshot.data().startDate !== baseline.startDate)
          throw codeError("dfplan/conflict");
        await Promise.all(
          changed.map(async (task) => {
            const row = await transaction.get(dbSdk.doc(tasks, task.id));
            if (
              (row.exists() ? (row.data().revision ?? 0) : undefined) !==
              expectedTasks.get(task.id)
            )
              throw codeError("dfplan/conflict");
          }),
        );
        if (myEpoch !== epoch || auth.currentUser?.uid !== uid)
          throw codeError("dfplan/not-admin");
        transaction.update(projectRef, {
          startDate: datesChanged
            ? project.startDate
            : snapshot.data().startDate,
          revision,
          updatedAt,
          updatedBy: uid,
        });
        for (const task of changed)
          transaction.set(dbSdk.doc(tasks, task.id), {
            task: cleanTask(task),
            revision,
            updatedAt,
            updatedBy: uid,
          });
        transaction.set(dbSdk.doc(history, String(revision)), {
          revision,
          text,
          textEn,
          actor: actor.displayName,
          actorEmail: email,
          actorUid: uid,
          createdAt: updatedAt,
        });
      });
      return;
    },
    async appendAudit(expectedRevision, text, textEn) {
      if (!member || !last || !auth.currentUser)
        throw codeError("dfplan/not-admin");

      if (
        [text, textEn].some(
          (value) =>
            typeof value !== "string" || value.length > 20000 || !value.trim(),
        )
      )
        throw codeError("dfplan/audit-format");
      const actor = { ...member },
        uid = auth.currentUser.uid,
        email = auth.currentUser.email || "",
        myEpoch = epoch;
      await dbSdk.runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(projectRef);
        if (!snapshot.exists() || snapshot.data().revision !== expectedRevision)
          throw codeError("dfplan/conflict");
        if (myEpoch !== epoch || !member || auth.currentUser?.uid !== uid)
          throw codeError("dfplan/not-admin");
        const revision = snapshot.data().revision + 1,
          updatedAt = dbSdk.serverTimestamp();
        // Existing project/history schema and consistentCommit rule; no task writes.
        transaction.update(projectRef, { revision, updatedAt, updatedBy: uid });
        transaction.set(dbSdk.doc(history, String(revision)), {
          revision,
          text,
          textEn,
          actor: actor.displayName,
          actorEmail: email,
          actorUid: uid,
          createdAt: updatedAt,
        });
      });
      return structuredClone(last);
    },
    async listPeople() {
      if (!member) throw codeError("dfplan/not-admin");
      const rows = await dbSdk.getDocsFromServer(
        dbSdk.collection(projectRef, "people"),
      );
      return rows.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    async addPerson(displayName, responsibility = "") {
      if (!member || member.canManagePeople !== true || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      const name = String(displayName || "").trim(),
        description = String(responsibility || "").trim();
      if (!validatePersonName(name) || description.length > 240)
        throw codeError("dfplan/person-format");
      const myEpoch = epoch,
        uid = auth.currentUser.uid,
        id = await personId(name),
        ref = dbSdk.doc(projectRef, "people", id);
      await dbSdk.runTransaction(db, async (tx) => {
        const existing = await tx.get(ref);
        if (epoch !== myEpoch || member?.canManagePeople !== true)
          throw codeError("dfplan/not-admin");
        if (existing.exists())
          throw codeError(
            existing.data().active
              ? "dfplan/person-exists"
              : "dfplan/person-removed",
          );
        const at = dbSdk.serverTimestamp();
        tx.set(ref, {
          displayName: name,
          nameKey: normalizePersonName(name),
          responsibility: description,
          active: true,
          createdAt: at,
          createdBy: uid,
          updatedAt: at,
          updatedBy: uid,
        });
      });
      return id;
    },
    async setPersonActive(id, active) {
      if (!member || member.canManagePeople !== true || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      if (!/^[a-f0-9]{64}$/.test(id)) throw codeError("dfplan/person-format");
      return dbSdk.updateDoc(dbSdk.doc(projectRef, "people", id), {
        active: !!active,
        updatedAt: dbSdk.serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
    },
    async listAdmins() {
      if (!member || !["owner", "admin"].includes(member.role))
        throw codeError("dfplan/not-admin");
      const rows = await dbSdk.getDocsFromServer(admins);
      return rows.docs
        .map((d) => ({
          email: d.data().email,
          displayName: d.data().displayName,
          active: d.data().active,
          role: d.data().role,
        }))
        .sort((a, b) =>
          a.role === "owner" ? -1 : a.email.localeCompare(b.email),
        );
    },
    async addAdmin(email, displayName) {
      const address = email.trim().toLowerCase(),
        name = displayName.trim();
      if (
        !member ||
        !auth.currentUser ||
        !["owner", "admin"].includes(member.role)
      )
        throw codeError("dfplan/not-admin");
      if (
        !/^[^/@\s]+@[^/@\s]+\.[^/@\s]+$/.test(address) ||
        !name ||
        name.length > 120
      )
        throw codeError("dfplan/admin-format");
      const ref = dbSdk.doc(admins, address);
      await dbSdk.runTransaction(db, async (transaction) => {
        const existing = await transaction.get(ref);
        if (existing.exists()) throw codeError("dfplan/admin-exists");
        const at = dbSdk.serverTimestamp();
        transaction.set(ref, {
          email: address,
          displayName: name,
          role: "admin",
          active: true,
          createdAt: at,
          updatedAt: at,
          createdBy: auth.currentUser.uid,
          updatedBy: auth.currentUser.uid,
        });
      });
    },
    async listInvites() {
      if (member?.role !== "owner") throw codeError("dfplan/not-admin");
      const rows = await dbSdk.getDocsFromServer(
        dbSdk.collection(db, "dfplanInvites"),
      );
      return rows.docs
        .map((d) => ({
          id: d.id,
          displayName: d.data().displayName,
          active: d.data().active,
          claimed: !!d.data().claimedBy,
          expired: d.data().expiresAt.toMillis() <= Date.now(),
          createdAt: d.data().createdAt.toMillis(),
        }))
        .sort((a, b) => b.createdAt - a.createdAt);
    },
    async createGuestLink() {
      if (member?.role !== "owner" || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      const bytes = crypto.getRandomValues(new Uint8Array(32)),
        token = btoa(String.fromCharCode.apply(null, Array.from(bytes)))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replaceAll("=", "");
      const at = dbSdk.serverTimestamp();
      await dbSdk.setDoc(dbSdk.doc(db, "dfplanInvites", token), {
        displayName: workspace.guestDisplayName || "Guest",
        canManagePeople: true,
        projectKey: workspace.projectKey,
        role: "editor",
        active: true,
        claimedBy: "",
        expiresAt: dbSdk.Timestamp.fromMillis(Date.now() + 6 * 86400000),
        createdAt: at,
        updatedAt: at,
        createdBy: auth.currentUser.uid,
        updatedBy: auth.currentUser.uid,
      });
      return new URL("./#invite=" + token, location.href).href;
    },
    async revokeInvite(id) {
      if (member?.role !== "owner" || !auth.currentUser)
        throw codeError("dfplan/not-admin");
      await dbSdk.updateDoc(dbSdk.doc(db, "dfplanInvites", id), {
        active: false,
        updatedAt: dbSdk.serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
    },
    async setAdminActive(email, active) {
      if (
        !member ||
        !auth.currentUser ||
        !["owner", "admin"].includes(member.role)
      )
        throw codeError("dfplan/not-admin");
      if (email === member.email) throw codeError("dfplan/self-disable");
      return dbSdk.updateDoc(dbSdk.doc(admins, email), {
        active: !!active,
        updatedAt: dbSdk.serverTimestamp(),
        updatedBy: auth.currentUser.uid,
      });
    },
  };
}
