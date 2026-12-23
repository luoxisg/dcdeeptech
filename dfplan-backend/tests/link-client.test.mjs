// Exercises the real web client with an in-memory Firebase SDK boundary.
// Firestore authorization is tested separately against the official emulator.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderPeople } from "./ui-render-harness.mjs";
const roster = (session) => renderPeople({ tasks: [] }, [], {
  ready: true, canManage: session.admin?.canManagePeople === true,
}, { s: (zh) => zh, esc: (value) => String(value), icon: () => "" });
const root = new URL("../../dfplan/", import.meta.url);
const { seedTasks } = await import(
  "data:text/javascript," +
    encodeURIComponent(await readFile(new URL("src/domain/seed-tasks.mjs", root), "utf8"))
);
const token = "A".repeat(43),
  project = "dfplanProjects/demo-project";
const tick = async () => {
  for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0));
};
let serial = 0;
async function harness({
  hash = "",
  user = null,
  claimed = false,
  directory = false,
  canManagePeople = false,
  googleRole = "owner",eventCount=0,
} = {}) {
  const time = (millis = Date.now()) => ({
    toMillis: () => millis,
    toDate: () => new Date(millis),
  });
  const records = new Map([
    ["dfplanConfig/workspace",{projectKey:"demo-project",taskPrefix:"TK"}],
    [project, { startDate: "", revision: 0, updatedAt: time() }],
    [
      "dfplanAdmins/owner@example.com",
      {
        email: "owner@example.com",
        displayName: "Owner",
        role: googleRole,
        active: true,
      },
    ],
    [
      "dfplanInvites/" + token,
      {
        displayName: "Guest",
        canManagePeople,
        projectKey: "demo-project",
        role: "editor",
        active: true,
        expiresAt: time(Date.now() + 86400000),
        claimedBy: claimed ? "guest-device" : "",
        createdAt: time(),
      },
    ],
    ...seedTasks.map((task) => [
      project + "/tasks/" + task.id,
      { task, revision: 0 },
    ]),
  ]);
  if (claimed)
    records.set("dfplanGuests/guest-device", {
      displayName: "Guest",
      projectKey: "demo-project",
      role: "editor",
      active: true,
      inviteId: token,
    });
  const snapshots = new Map(),
    authListeners = new Set(),
    auth = { currentUser: user };
  let signIns = 0,
    localPersistence = false;
  const ref = (path) => ({ path });
  for(let revision=1;revision<=eventCount;revision++)records.set(project+"/history/"+revision,{revision,actor:"Guest",text:"event",textEn:"event",createdAt:time()});
  const snap = (r) =>
    ["/people","/tasks","/history"].some(s=>r.path===project+s)
      ? {
          docs: [...records.keys()]
            .filter((p) => p.startsWith(r.path + "/"))
            .filter(p=>!r.cursor || records.get(p).revision<r.cursor)
            .sort((a,b)=>(records.get(b).revision||0)-(records.get(a).revision||0))
            .slice(0,r.limit)
            .map((p) => ({
              id: p.split("/").at(-1),
              data: () => records.get(p),
            })),
          metadata: { fromCache: false, hasPendingWrites: false },
        }
      : {
          id: r.path.split("/").at(-1),
          exists: () => records.has(r.path),
          data: () => records.get(r.path),
          metadata: { fromCache: false, hasPendingWrites: false },
        };
  const emit = (path) => {
    for (const cb of snapshots.get(path) || [])
      queueMicrotask(() => cb(snap(ref(path))));
  };
  const write = (r, data, merge = false) => {
    records.set(r.path, merge ? { ...records.get(r.path), ...data } : data);
    emit(r.path);
    emit(r.path.split("/").slice(0, -1).join("/"));
  };
  const emitAuth = () => {
    for (const cb of authListeners) queueMicrotask(() => cb(auth.currentUser));
  };
  const anonymous = { uid: "guest-device", email: null, isAnonymous: true };
  const authSdk = {
    getAuth: () => auth,
    browserLocalPersistence: "LOCAL",
    setPersistence: async (a, p) => {
      localPersistence = p === "LOCAL";
    },
    onAuthStateChanged: (a, cb) => {
      authListeners.add(cb);
      queueMicrotask(() => cb(a.currentUser));
    },
    signInAnonymously: async () => {
      signIns++;
      auth.currentUser = anonymous;
      emitAuth();
      return { user: anonymous };
    },
    signOut: async () => {
      auth.currentUser = null;
      emitAuth();
    },
    GoogleAuthProvider: class {
      setCustomParameters() {}
    },
    signInWithPopup: async () => {
      throw Error("Unexpected Google login");
    },
  };
  const dbSdk = {
    initializeFirestore: () => ({}),
    memoryLocalCache: () => ({}),
    doc: (base, ...parts) =>
      ref([base.path, ...parts].filter(Boolean).join("/")),
    collection: (base, ...parts) =>
      ref([base.path, ...parts].filter(Boolean).join("/")),
    query: (r,...opts) => Object.assign({},r,...opts),
    startAfter:d=>({cursor:d.data().revision}),
    orderBy: () => null,
    limit: n => ({limit:n}),
    serverTimestamp: () => time(),
    Timestamp: { fromMillis: time },
    getDocFromServer: async (r) => snap(r),
    getDocsFromServer: async (r) => r.path===project+"/history"?snap(r):({
      docs: [...records.keys()]
        .filter(
          (p) =>
            p.startsWith(r.path + "/") &&
            !p.slice(r.path.length + 1).includes("/"),
        )
        .map((p) => snap(ref(p))),
    }),
    onSnapshot: (r, options, cb) => {
      const list = snapshots.get(r.path) || new Set();
      list.add(cb);
      snapshots.set(r.path, list);
      queueMicrotask(() => {
        if (list.has(cb)) cb(snap(r));
      });
      return () => list.delete(cb);
    },
    setDoc: async (r, data) => write(r, data),
    updateDoc: async (r, data) => write(r, data, true),
    runTransaction: async (db, cb) => {
      const writes = [];
      await cb({
        get: async (r) => snap(r),
        set: (r, d) => writes.push([r, d, false]),
        update: (r, d) => writes.push([r, d, true]),
      });
      for (const args of writes) write(...args);
    },
  };
  globalThis.__dfplanTestSdk = {
    app: { initializeApp: () => ({}) },
    auth: authSdk,
    firestore: dbSdk,
  };
  globalThis.location = new URL("https://dcdeeptech.com/dfplan/" + hash);
  const initialLocation = location.href;
  globalThis.window = {
    history: {
      replaceState: (a, b, url) => {
        globalThis.location = new URL(url, location.href);
      },
    },
  };
  const adapterRoot = new URL("src/adapters/", root);
  let source = await readFile(new URL("firestore-client.mjs", adapterRoot), "utf8");
  source = source.replace(/from ["'](\.\.?\/[^"']+)["']/g,(_,path)=>"from "+JSON.stringify(new URL(path,adapterRoot).href));
  for (const [file, key] of [
    ["app", "app"],
    ["auth", "auth"],
    ["firestore", "firestore"],
  ])
    source = source.replace(
      'import(base + "firebase-' + file + '.js")',
      "Promise.resolve(globalThis.__dfplanTestSdk." + key + ")",
    );
  const module = await import(
    "data:text/javascript," + encodeURIComponent(source) + "#case" + serial++
  );
  const sessions = [],
    projects = [],
    errors = [],
    peopleEvents = [];
  const client = await module.connectBackend(
    (s) => sessions.push(s),
    (p) => projects.push(p),
    (e) => errors.push(e),
    directory ? (rows) => peopleEvents.push(rows) : null,
  );
  await tick();
  return {
    client,
    records,
    sessions,
    projects,
    errors,
    peopleEvents,
    emit,
    auth,
    signIns: () => signIns,
    persistence: () => localPersistence,
    initialLocation,
  };
}
test("Guest clicks once to claim, saves with his own audit identity, and revocation clears access", async () => {
  const h = await harness({ hash: "#invite=" + token });
  assert.equal(h.sessions.at(-1).phase, "invited");
  assert.equal(h.records.has("dfplanGuests/guest-device"), false);
  assert.equal(location.hash, "");
  assert.equal(h.persistence(), true);
  await h.client.loginWithLink();
  await tick();
  assert.equal(h.signIns(), 1);
  assert.equal(h.sessions.at(-1).phase, "ready");
  assert.equal(h.sessions.at(-1).admin.role, "editor");
  assert.equal(
    h.records.get("dfplanInvites/" + token).claimedBy,
    "guest-device",
  );
  assert.equal(h.projects.at(-1).project.tasks.length, 10);
  const next = structuredClone(h.projects.at(-1).project);
  next.tasks[0].next = "Guest added a family memory";
  next.tasks[0].assignee = "Alex Example";
  await h.client.save(next, 0, "修改行动", "Updated action");
  await tick();
  assert.equal(
    h.records.get(project + "/tasks/TK-01").task.assignee,
    "Alex Example",
  );
  assert.equal(h.records.get(project + "/history/1").actor, "Guest");
  assert.equal(h.records.get(project + "/history/1").actorEmail, "");
  await assert.rejects(
    h.client.listAdmins(),
    (e) => e.code === "dfplan/not-admin",
  );
  await assert.rejects(
    h.client.addAdmin("new@example.com", "New"),
    (e) => e.code === "dfplan/not-admin",
  );
  await assert.rejects(
    h.client.createGuestLink(),
    (e) => e.code === "dfplan/not-admin",
  );
  h.records.get("dfplanInvites/" + token).active = false;
  h.emit("dfplanInvites/" + token);
  await tick();
  assert.equal(h.sessions.at(-1).phase, "denied");
  await assert.rejects(h.client.reload(), (e) => e.code === "dfplan/not-admin");
});
test("the same browser returns directly without reusing the invitation or creating another anonymous user", async () => {
  const h = await harness({
    user: { uid: "guest-device", email: null, isAnonymous: true },
    claimed: true,
  });
  assert.equal(h.sessions.at(-1).phase, "ready");
  assert.equal(h.signIns(), 0);
  assert.equal(h.projects.at(-1).project.tasks.length, 10);
  assert.equal(h.errors.length, 0);
  await h.client.logout();
  await tick();
  assert.equal(h.sessions.at(-1).phase, "signed-out");
});
test("Google owner access stays available and creates or revokes private Guest links", async () => {
  const h = await harness({
    user: {
      uid: "owner",
      email: "owner@example.com",
      emailVerified: true,
      isAnonymous: false,
      providerData: [{ providerId: "google.com" }],
    },
  });
  assert.equal(h.sessions.at(-1).admin.role, "owner");
  const link = await h.client.createGuestLink();
  const newToken = new URLSearchParams(new URL(link).hash.slice(1)).get(
    "invite",
  );
  assert.match(newToken, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(h.records.get("dfplanInvites/" + newToken).role, "editor");
  await h.client.revokeInvite(newToken);
  assert.equal(h.records.get("dfplanInvites/" + newToken).active, false);
  assert.equal((await h.client.listAdmins())[0].role, "owner");
});
test("a used invitation on a different browser does not create a membership or load private records", async () => {
  const h = await harness({ hash: "#invite=" + token });
  h.records.get("dfplanInvites/" + token).claimedBy = "another-device";
  await h.client.loginWithLink();
  await tick();
  assert.equal(h.sessions.at(-1).phase, "denied");
  assert.equal(h.projects.length, 0);
  assert.equal(h.records.has("dfplanGuests/guest-device"), false);
});

test("editing an older task with an empty assignee preserves its legacy task schema", async () => {
  const h = await harness({
    user: { uid: "guest-device", email: null, isAnonymous: true },
    claimed: true,
  });
  delete h.records.get(project + "/tasks/TK-01").task.assignee;
  await h.client.reload();
  const next = structuredClone(h.projects.at(-1).project);
  next.tasks[0].next = "A progress edit before the name migration";
  next.tasks[0].assignee = "";
  await h.client.save(next, 0, "Progress", "Progress");
  assert.equal(
    Object.hasOwn(h.records.get(project + "/tasks/TK-01").task, "assignee"),
    false,
  );
});

test("stewardship records survive cloud save and reload without changing progress", async () => {
  const h = await harness({
    user: { uid: "guest-device", email: null, isAnonymous: true },
    claimed: true,
  });
  const next = structuredClone(h.projects.at(-1).project);
  const original = structuredClone(next.tasks[0]);
  const records = {
    reviewer: "Family reviewer (pending agreement)",
    backup: "Archive custodian (pending agreement)",
    claimedOn: "2026-11-17",
    effort: "1 hour per week (proposal)",
    blockers: "Budget decision pending",
    outcomes: "Controlled register batch-001",
    recovery: "2026-11-17: sample audio restored; record R-001",
  };
  Object.assign(next.tasks[0], records);
  await h.client.save(next, 0, "Planning records", "Planning records");
  await h.client.reload();
  const saved = h.projects.at(-1).project.tasks.find(t => t.id === original.id);
  for (const [key, value] of Object.entries(records)) assert.equal(saved[key], value);
  for (const key of ["status", "accepted", "completed", "evidence", "assignee"])
    assert.equal(saved[key], original[key]);
});

test("an intentional assignee clear is explicit so the backend can distinguish an older client", async () => {
  const h = await harness({
    user: { uid: "guest-device", email: null, isAnonymous: true },
    claimed: true,
  });
  h.records.get(project + "/tasks/TK-01").task.assignee = "Alex Example";
  await h.client.reload();
  const next = structuredClone(h.projects.at(-1).project);
  next.tasks[0].assignee = "";
  await h.client.save(next, 0, "Clear person", "Clear person");
  assert.equal(
    Object.hasOwn(h.records.get(project + "/tasks/TK-01").task, "assignee"),
    true,
  );
  assert.equal(h.records.get(project + "/tasks/TK-01").task.assignee, "");
});

test("Google owner directory changes stream independently while existing task assignments stay unchanged", async () => {
  const h = await harness({
    directory: true,
    user: {
      uid: "owner",
      email: "owner@example.com",
      emailVerified: true,
      isAnonymous: false,
      providerData: [{ providerId: "google.com" }],
    },
  });
  assert.deepEqual(h.peopleEvents.at(-1), []);
  const before = JSON.stringify(h.records.get(project + "/tasks/TK-01"));
  const id = await h.client.addPerson("Alex Example", "Archives");
  await tick();
  assert.match(id, /^[a-f0-9]{64}$/);
  assert.equal(h.peopleEvents.at(-1)[0].displayName, "Alex Example");
  await assert.rejects(
    h.client.addPerson(" ALEX  Example ", "Other"),
    (e) => e.code === "dfplan/person-exists",
  );
  await h.client.setPersonActive(id, false);
  await tick();
  assert.equal(h.peopleEvents.at(-1)[0].active, false);
  assert.equal(JSON.stringify(h.records.get(project + "/tasks/TK-01")), before);
  await assert.rejects(
    h.client.addPerson("Alex Example", "Other"),
    (e) => e.code === "dfplan/person-removed",
  );
  await h.client.setPersonActive(id, true);
  await tick();
  assert.equal(h.peopleEvents.at(-1)[0].active, true);
  await h.client.logout();
  await tick();
  const count = h.peopleEvents.length;
  h.emit(project + "/people");
  await tick();
  assert.equal(h.peopleEvents.length, count);
});
test("an ordinary invitation named Guest cannot add, remove or restore personnel through the real client", async () => {
  const h = await harness({
    directory: true,
    user: { uid: "guest-device", email: null, isAnonymous: true },
    claimed: true,
  });
  assert.deepEqual(await h.client.listPeople(), []);
  assert.equal(h.sessions.at(-1).admin.canManagePeople, false);
  assert.ok(!roster(h.sessions.at(-1)).includes('data-cmd="person-dialog"'));
  await assert.rejects(
    h.client.addPerson("New person", ""),
    (e) => e.code === "dfplan/not-admin",
  );
  await assert.rejects(
    h.client.setPersonActive("a".repeat(64), false),
    (e) => e.code === "dfplan/not-admin",
  );
  await assert.rejects(
    h.client.setPersonActive("a".repeat(64), true),
    (e) => e.code === "dfplan/not-admin",
  );
});

test("authorized Guest manages people using a protected invitation, without admin or invitation powers", async () => {
  const h = await harness({ directory: true, canManagePeople: true,
    user: { uid: "guest-device", email: null, isAnonymous: true }, claimed: true });
  assert.equal(h.sessions.at(-1).admin.canManagePeople, true);
  assert.ok(roster(h.sessions.at(-1)).includes('data-cmd="person-dialog"'));
  const id = await h.client.addPerson("Alex Example", "Archives");
  await h.client.setPersonActive(id, false);
  await h.client.setPersonActive(id, true);
  assert.equal(h.records.get(project + "/people/" + id).active, true);
  for (const operation of [() => h.client.listAdmins(), () => h.client.addAdmin("new@example.com", "New"),
    () => h.client.setAdminActive("owner@example.com", false), () => h.client.createGuestLink(),
    () => h.client.listInvites(), () => h.client.revokeInvite(token)])
    await assert.rejects(operation, e => e.code === "dfplan/not-admin");
  h.records.get("dfplanInvites/" + token).canManagePeople = false;
  h.emit("dfplanInvites/" + token);
  await tick();
  assert.equal(h.sessions.at(-1).phase, "ready");
  assert.equal(h.sessions.at(-1).admin.canManagePeople, false);
  assert.ok(!roster(h.sessions.at(-1)).includes('data-cmd="person-dialog"'));
  await assert.rejects(h.client.addPerson("Other", ""), e => e.code === "dfplan/not-admin");
  await assert.rejects(h.client.setPersonActive(id, false), e => e.code === "dfplan/not-admin");
  // A guest membership field cannot grant the permission back.
  h.records.get("dfplanGuests/guest-device").canManagePeople = true;
  h.emit("dfplanGuests/guest-device");
  await tick();
  assert.equal(h.sessions.at(-1).admin.canManagePeople, false);
});

test("an authorized invitation remains effective after a display-name change and loses access on revocation", async () => {
  const h = await harness({ directory: true, canManagePeople: true,
    user: { uid: "guest-device", email: null, isAnonymous: true }, claimed: true });
  h.records.get("dfplanGuests/guest-device").displayName = "Different display name";
  h.emit("dfplanGuests/guest-device");
  await tick();
  const id = await h.client.addPerson("Example", "");
  h.records.get("dfplanInvites/" + token).active = false;
  h.emit("dfplanInvites/" + token);
  await tick();
  assert.equal(h.sessions.at(-1).phase, "denied");
  await assert.rejects(h.client.setPersonActive(id, false), e => e.code === "dfplan/not-admin");
});

test("both Google owner and admin retain all personnel actions and matching page controls", async () => {
  for (const googleRole of ["owner", "admin"]) {
    const h = await harness({ directory: true, googleRole,
      user: { uid: "owner", email: "owner@example.com", emailVerified: true,
        isAnonymous: false, providerData: [{ providerId: "google.com" }] } });
    assert.equal(h.sessions.at(-1).admin.canManagePeople, true);
    assert.ok(roster(h.sessions.at(-1)).includes('data-cmd="person-dialog"'));
    const id = await h.client.addPerson("Google test", "");
    await h.client.setPersonActive(id, false);
    await h.client.setPersonActive(id, true);
    assert.equal(h.records.get(project + "/people/" + id).active, true);
  }
});

test('Google administrators publish pricing atomically with revision history; stale edits are rejected',async()=>{
 const h=await harness({user:{uid:'owner',email:'owner@example.com',emailVerified:true,isAnonymous:false,providerData:[{providerId:'google.com'}]}});
 const {defaultUnitRates}=await import('../../dfplan/unit-pricing.mjs');
 const beforeTasks=JSON.stringify([...h.records].filter(([p])=>p.startsWith(project+'/tasks/')||p.startsWith(project+'/history/')));
 assert.equal(await h.client.getPricing(),null);
 const record=await h.client.savePricing({...defaultUnitRates},0,'Initial reviewed tariff');
 assert.equal(record.revision,1);assert.equal(record.rates.page,200);
 assert.ok(h.records.has(project+'/settings/digitizationPricing/versions/1'));
 await assert.rejects(h.client.savePricing({...defaultUnitRates,page:300},0,'Stale edit'),{code:'dfplan/pricing-conflict'});
 assert.equal(JSON.stringify([...h.records].filter(([p])=>p.startsWith(project+'/tasks/')||p.startsWith(project+'/history/'))),beforeTasks);
});
test('Guest can read published pricing but cannot publish it even with personnel permission',async()=>{
 const h=await harness({hash:'#invite='+token,canManagePeople:true});await h.client.loginWithLink();await tick();
 const {defaultUnitRates}=await import('../../dfplan/unit-pricing.mjs');
 h.records.set(project+'/settings/digitizationPricing',{currency:'SGD',rates:{...defaultUnitRates},revision:1});
 assert.equal((await h.client.getPricing()).revision,1);
 await assert.rejects(h.client.savePricing({...defaultUnitRates},1,'Forbidden'),{code:'dfplan/not-admin'});
 await h.client.logout();await tick();await assert.rejects(h.client.getPricing(),{code:'dfplan/not-admin'});
});

test('handover audit appends an existing-schema revision/history entry without modifying any task or start date',async()=>{
 const h=await harness({user:{uid:'owner',email:'owner@example.com',emailVerified:true,isAnonymous:false,providerData:[{providerId:'google.com'}]}});
 const before=JSON.stringify([...h.records].filter(([path])=>path.startsWith(project+'/tasks/'))),start=h.records.get(project).startDate;
 const event='Requested handover download {"role":"owner","format":"zip","includeSealed":false}';
 const result=await h.client.appendAudit(0,event,event);
 assert.equal(h.records.get(project).revision,1);assert.equal(h.records.get(project).startDate,start);assert.equal(h.records.get(project+'/history/1').text,event);assert.equal(result.project.history.some(e=>e.text===event),true);assert.equal(JSON.stringify([...h.records].filter(([path])=>path.startsWith(project+'/tasks/'))),before);
 await assert.rejects(h.client.appendAudit(0,event,event),{code:'dfplan/conflict'});
 assert.equal(h.records.has(project+'/history/2'),false);
});
test('authorized editor audit retains existing membership restrictions and fails after revocation',async()=>{
 const h=await harness({user:{uid:'guest-device',email:null,isAnonymous:true},claimed:true});
 await h.client.appendAudit(0,'请求下载数采移交包 editor json','Requested handover editor json');assert.equal(h.records.get(project+'/history/1').actor,'Guest');
 h.records.get('dfplanInvites/'+token).active=false;h.emit('dfplanInvites/'+token);await tick();
 await assert.rejects(h.client.appendAudit(1,'Denied','Denied'),{code:'dfplan/not-admin'});
 assert.equal(h.records.has(project+'/history/2'),false);
});

test("different task commits merge, while a stale edit to the same task conflicts",async()=>{
 const h=await harness({user:{uid:"guest-device",email:null,isAnonymous:true},claimed:true});
 const next=structuredClone(h.projects.at(-1).project);
 const other=h.records.get(project+"/tasks/TK-02");
 other.task.next="external edit";other.revision=1;
 h.records.get(project).revision=1;
 next.tasks[0].next="local edit";
 await h.client.save(next,0,"edit","edit");
 assert.equal(h.records.get(project+"/tasks/TK-02").task.next,"external edit");
 assert.equal(h.records.get(project+"/tasks/TK-01").revision,2);
 const stale=structuredClone(h.projects.at(-1).project);
 stale.tasks[0].next="stale";
 h.records.get(project+"/tasks/TK-01").revision=3;
 await assert.rejects(h.client.save(stale,2,"edit","edit"),{code:"dfplan/conflict"});
});

test("history pages keep their order and JSON export includes unloaded records",async()=>{
 const h=await harness({user:{uid:"guest-device",email:null,isAnonymous:true},claimed:true,eventCount:115});
 assert.equal(h.projects.at(-1).project.history.length,50);
 await h.client.olderHistory();
 assert.equal(h.projects.at(-1).project.history.length,100);
 assert.equal((await h.client.fullHistory()).length,115);
 await h.client.olderHistory();
 const last=h.projects.at(-1);
 assert.equal(last.moreHistory,false);
 assert.deepEqual(last.project.history.map(r=>Number(r.id)),Array.from({length:115},(_,i)=>i+1));
});
