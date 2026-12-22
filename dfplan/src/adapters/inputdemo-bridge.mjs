import { normalizePersonName } from "../domain/people-model.mjs";

const DB_NAME = "inputdemo-family-album";
const SAMPLE_CONFIRMED = new Set(["sg54", "sg14", "sample2"]);
const SAMPLE_PUBLIC = new Set([
  "sg54",
  "sg14",
  "sample0",
  "sample1",
  "sample2",
  "sample3",
  "sample4",
]);

function readAllFromStore(db, storeName) {
  if (!db.objectStoreNames.contains(storeName)) return Promise.resolve([]);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

function normDfMeta(photo) {
  const d = photo?.df && typeof photo.df === "object" ? photo.df : {};
  const id = String(photo?.id || "");
  const verification = ["unverified", "confirmed", "conflict"].includes(
    d.verification,
  )
    ? d.verification
    : SAMPLE_CONFIRMED.has(id)
      ? "confirmed"
      : "unverified";
  const sensitivity = ["public", "family", "sealed"].includes(d.sensitivity)
    ? d.sensitivity
    : SAMPLE_PUBLIC.has(id)
      ? "public"
      : "family";
  return {
    verification,
    sensitivity,
    assetType: typeof d.assetType === "string" ? d.assetType : "photos",
    source: typeof d.source === "string" ? d.source : "",
    controlledReference:
      typeof d.controlledReference === "string" ? d.controlledReference : "",
    conflictNote: typeof d.conflictNote === "string" ? d.conflictNote : "",
    oralStatus: typeof d.oralStatus === "string" ? d.oralStatus : "none",
    verifiedAt: typeof d.verifiedAt === "string" ? d.verifiedAt : "",
  };
}

/**
 * Safely reads same-origin inputdemo IndexedDB without creating an empty database
 * if the user has never opened /inputdemo/ in this browser.
 */
export async function readInputdemoSnapshot() {
  if (typeof indexedDB === "undefined") {
    return { exists: false, photos: [], people: [], source: "unavailable" };
  }
  return new Promise((resolve) => {
    let abortedNew = false;
    let req;
    try {
      req = indexedDB.open(DB_NAME);
    } catch {
      resolve({ exists: false, photos: [], people: [], source: "unavailable" });
      return;
    }
    req.onupgradeneeded = (ev) => {
      if (ev.oldVersion === 0) {
        abortedNew = true;
        try {
          req.transaction?.abort();
        } catch {}
      }
    };
    req.onerror = () => {
      resolve({
        exists: false,
        photos: [],
        people: [],
        source: abortedNew ? "not-initialized" : "error",
      });
    };
    req.onsuccess = async () => {
      const db = req.result;
      try {
        const [photos, people] = await Promise.all([
          readAllFromStore(db, "album"),
          readAllFromStore(db, "people"),
        ]);
        db.close();
        resolve({
          exists: photos.length > 0 || people.length > 0,
          photos,
          people,
          source: "indexeddb",
        });
      } catch {
        try {
          db.close();
        } catch {}
        resolve({ exists: false, photos: [], people: [], source: "error" });
      }
    };
  });
}

/** Parses an exported JSON file from inputdemo (album_records.json, facts_and_assertions.json, people.json, or album-*.json). */
export function parseInputdemoJsonText(text) {
  const parsed = JSON.parse(text);
  if (Array.isArray(parsed)) {
    return { exists: parsed.length > 0, photos: parsed, people: [], source: "file" };
  }
  if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.records)) {
      return {
        exists: parsed.records.length > 0,
        photos: parsed.records.filter((r) => !r?.redacted),
        people: Array.isArray(parsed.people) ? parsed.people : [],
        source: "file",
      };
    }
    if (Array.isArray(parsed.facts)) {
      return {
        exists: parsed.facts.length > 0,
        photos: [],
        people: [],
        directFacts: parsed.facts.filter((f) => !f?.redacted),
        source: "file",
      };
    }
    if (Array.isArray(parsed.people)) {
      return {
        exists: parsed.people.length > 0,
        photos: [],
        people: parsed.people.filter((p) => !p?.redacted),
        source: "file",
      };
    }
  }
  throw Error("Unrecognized inputdemo JSON format.");
}

export function summarizeInputdemo(snapshot) {
  const photos = Array.isArray(snapshot?.photos) ? snapshot.photos : [];
  const storedPeople = Array.isArray(snapshot?.people) ? snapshot.people : [];
  let confirmed = 0,
    unverified = 0,
    conflict = 0,
    sealed = 0,
    withAudio = 0;
  const peopleByNorm = new Map();
  const addPersonName = (displayName, bio = "") => {
    const clean = String(displayName || "").trim();
    const norm = normalizePersonName(clean);
    if (!norm || peopleByNorm.has(norm)) return;
    peopleByNorm.set(norm, { displayName: clean, responsibility: bio });
  };
  for (const p of storedPeople) {
    if (!p || p.redacted) continue;
    addPersonName(p.displayName || p.key, p.bio || "");
  }
  const assertions = [];
  if (Array.isArray(snapshot?.directFacts)) {
    for (const f of snapshot.directFacts) {
      if (!f || f.redacted || !f.text) continue;
      if (f.status === "confirmed") confirmed++;
      else if (f.status === "conflict") conflict++;
      else unverified++;
      if (f.sensitivity === "sealed") sealed++;
      assertions.push({
        evidenceRef: String(f.evidenceRef || f.id || ""),
        text: String(f.text),
        source: [f.evidenceRef, f.controlledReference, f.source]
          .filter(Boolean)
          .join(" · "),
        note: String(f.note || ""),
        status: ["unverified", "confirmed", "conflict"].includes(f.status)
          ? f.status
          : "unverified",
        sensitivity: f.sensitivity || "family",
      });
    }
  }
  for (const item of photos) {
    if (!item || item.redacted || !item.id) continue;
    const df = normDfMeta(item);
    if (df.verification === "confirmed") confirmed++;
    else if (df.verification === "conflict") conflict++;
    else unverified++;
    if (df.sensitivity === "sealed") sealed++;
    if (item.audio || item.hasAudio) withAudio++;
    for (const name of Array.isArray(item.people) ? item.people : []) {
      addPersonName(name);
    }
    const evidenceRef = "photo:" + item.id;
    const title = String(item.title || item.id).trim();
    const text = [
      title,
      item.taken ? `[${item.taken}]` : "",
      item.place ? `@ ${item.place}` : "",
      Array.isArray(item.people) && item.people.length
        ? item.people.join("、")
        : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const source = [evidenceRef, df.controlledReference, df.source]
      .filter(Boolean)
      .join(" · ");
    const note = [
      df.conflictNote ? `不同说法 / Conflict: ${df.conflictNote}` : "",
      item.story ? String(item.story).slice(0, 180) : "",
    ]
      .filter(Boolean)
      .join("\n");
    assertions.push({
      evidenceRef,
      text: text.slice(0, 220),
      source: source.slice(0, 180),
      note: note.slice(0, 260),
      status: df.verification,
      sensitivity: df.sensitivity,
    });
  }
  return {
    exists: !!snapshot?.exists || photos.length > 0 || assertions.length > 0 || peopleByNorm.size > 0,
    source: snapshot?.source || "none",
    totalPhotos: photos.length,
    confirmed,
    unverified,
    conflict,
    sealed,
    withAudio,
    people: [...peopleByNorm.values()],
    peopleCount: peopleByNorm.size,
    assertions,
  };
}

export function extractPhotoRef(source = "") {
  const match = String(source || "").match(/\bphoto:([a-zA-Z0-9_-]{1,64})\b/);
  return match ? match[1] : "";
}

export function inputdemoUrl({ photoId = "", personName = "", lang = "" } = {}) {
  const params = new URLSearchParams();
  if (new URLSearchParams(globalThis.location?.search).get("demo") === "1") params.set("demo", "1");
  if (photoId) {
    params.set("photo", photoId);
  } else if (personName) {
    const clean = String(personName).trim();
    if (/^(?:吴一贤|吳一賢|patrick\s+goh)$/i.test(clean)) {
      params.set("person", "patrick-goh");
    } else if (/^(?:李光耀|lee\s+kuan\s+yew)$/i.test(clean)) {
      params.set("person", "lee-kuan-yew");
    } else {
      params.set("q", clean);
    }
  }
  if (lang === "en" || lang === "zh") params.set("lang", lang);
  const qs = params.toString();
  return "../inputdemo/" + (qs ? "?" + qs : "");
}
