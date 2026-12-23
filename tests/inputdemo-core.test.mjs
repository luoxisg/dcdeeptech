import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { webcrypto } from "node:crypto";

function loadInputdemoCore() {
  const appPath = path.resolve(process.cwd(), "inputdemo/app.js");
  const code = fs.readFileSync(appPath, "utf8");
  // Stop right before createRoot(...).render(...) so we only evaluate module + core exports in Node.
  const mountIdx = code.lastIndexOf("(0,Yg.createRoot)(");
  assert.ok(mountIdx > 0, "Expected React mount call at end of inputdemo/app.js");
  const headlessCode = code.slice(0, mountIdx) + "})();";

  const noop = () => {};
  const fakeEl = {
    style: {},
    dataset: {},
    setAttribute: noop,
    appendChild: noop,
    remove: noop,
    addEventListener: noop,
    removeEventListener: noop,
  };
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    URL,
    Blob,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint32Array,
    DataView,
    ArrayBuffer,
    Map,
    Set,
    Promise,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    crypto: webcrypto,
    atob: (s) => Buffer.from(s, "base64").toString("binary"),
    btoa: (s) => Buffer.from(s, "binary").toString("base64"),
    location: { search: "", href: "http://localhost/inputdemo/", origin: "http://localhost" },
    history: { pushState: noop, replaceState: noop },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    navigator: { language: "zh-CN", userAgent: "node-test" },
    document: {
      documentElement: fakeEl,
      head: fakeEl,
      body: fakeEl,
      createElement: () => ({ ...fakeEl }),
      getElementById: () => fakeEl,
      addEventListener: noop,
      removeEventListener: noop,
      querySelector: () => null,
    },
    window: null,
    self: null,
    globalThis: null,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(headlessCode, sandbox, { filename: "inputdemo/app.js" });
  assert.ok(sandbox.__DF_INPUTDEMO_CORE__, "Expected __DF_INPUTDEMO_CORE__ to be exported");
  return sandbox.__DF_INPUTDEMO_CORE__;
}

const core = loadInputdemoCore();

test("normDf preserves v1/v2 defaults and normalizes Delivery/Gov fields", () => {
  const d = core.normDf(null, "custom-1");
  assert.equal(d.verification, "unverified");
  assert.equal(d.sensitivity, "family");
  assert.equal(d.language, "cmn");
  assert.equal(d.contentOrigin, "human_authored");
  assert.equal(d.consent.licenseType, "family_owned");
  assert.equal(d.deletedAt, "");
  assert.deepEqual(Array.from(d.timecodes), []);

  const sg = core.normDf(null, "sg54");
  assert.equal(sg.consent.licenseType, "archival_licensed");

  const withFields = core.normDf(
    {
      language: "nan",
      contentOrigin: "ai_assisted_draft",
      timecodes: [{ sec: 12.4, photoId: "p1", label: "Intro" }],
      consent: { licenseType: "rights_unknown", consentRef: "WU-04-009", revokedAt: "2026-12-22" },
    },
    "p1",
  );
  assert.equal(withFields.language, "nan");
  assert.equal(withFields.contentOrigin, "ai_assisted_draft");
  assert.equal(withFields.timecodes[0].sec, 12);
  assert.equal(withFields.consent.consentRef, "WU-04-009");
  assert.equal(withFields.consent.revokedAt, "2026-12-22");
});

test("PDPA s.4(4) flags deceased individuals under 10 years and gates Public exports", () => {
  const peopleMap = new Map([
    ["Recent Elder", core.normPerson({ displayName: "Recent Elder", deathYear: "2020", vitalStatus: "unknown" }, "Recent Elder")],
    ["Historical Elder", core.normPerson({ displayName: "Historical Elder", deathYear: "1990", vitalStatus: "deceased_over_10y" }, "Historical Elder")],
    ["Status Flagged", core.normPerson({ displayName: "Status Flagged", vitalStatus: "deceased_under_10y" }, "Status Flagged")],
  ]);

  const recent = core.dfCheckPdpaDeceased10y({ people: ["Recent Elder"] }, peopleMap, 2026);
  assert.equal(recent.protected, true);
  assert.equal(recent.people.length, 1);

  const hist = core.dfCheckPdpaDeceased10y({ people: ["Historical Elder"] }, peopleMap, 2026);
  assert.equal(hist.protected, false);

  const flagged = core.dfCheckPdpaDeceased10y({ people: ["Status Flagged"] }, peopleMap, 2026);
  assert.equal(flagged.protected, true);

  // Public viewing gate
  assert.equal(core.dfCanViewRecord("public", "public", false, { publicDisplay: true, licenseType: "family_owned" }, false), true);
  assert.equal(core.dfCanViewRecord("public", "public", false, { publicDisplay: true, licenseType: "family_owned" }, true), false);
  assert.equal(core.dfCanViewRecord("public", "public", false, { publicDisplay: true, revokedAt: "2026-12-22", licenseType: "family_owned" }, false), false);
  assert.equal(core.dfCanViewRecord("public", "public", false, { publicDisplay: true, licenseType: "rights_unknown" }, false), false);
  assert.equal(core.dfCanViewRecord("sealed", "owner", false, { publicDisplay: true }, false), false);
  assert.equal(core.dfCanViewRecord("sealed", "owner", true, { publicDisplay: true }, false), true);
});

test("dfPairFrontBackFiles pairs Epson FastFoto _a/_b and _front/_back files", () => {
  const files = [
    { name: "IMG_001_a.jpg", webkitRelativePath: "Box1/IMG_001_a.jpg" },
    { name: "IMG_001_b.jpg", webkitRelativePath: "Box1/IMG_001_b.jpg" },
    { name: "scan02_back.png", webkitRelativePath: "Box1/scan02_back.png" },
    { name: "scan02_front.png", webkitRelativePath: "Box1/scan02_front.png" },
    { name: "solo.webp", webkitRelativePath: "Box1/solo.webp" },
  ];
  const pairs = core.dfPairFrontBackFiles(files);
  assert.equal(pairs.length, 3);
  assert.equal(pairs[0].front.name, "IMG_001_a.jpg");
  assert.equal(pairs[0].back.name, "IMG_001_b.jpg");
  assert.equal(pairs[1].front.name, "scan02_front.png");
  assert.equal(pairs[1].back.name, "scan02_back.png");
  assert.equal(pairs[2].front.name, "solo.webp");
  assert.equal(pairs[2].back, null);
});

test("dfMergeReviewFeedback fills blanks safely and flags differing memories as conflict", () => {
  const existing = [
    {
      id: "p1",
      title: "Old Market",
      taken: "1967",
      place: "",
      people: ["Grandpa"],
      story: "",
      df: core.normDf({ verification: "unverified" }, "p1"),
    },
  ];
  const feedback = {
    schema: "deepfamily-review-feedback-v1",
    reviewer: "Aunt May",
    submittedAt: "2026-12-22",
    items: [
      {
        photoId: "p1",
        taken: "1968", // conflicts with 1967 -> must NOT overwrite
        place: "Chinatown, Singapore", // fills empty place
        people: "Grandpa, Uncle Tan", // appends Uncle Tan
        account: "I remember this was right after Chinese New Year.",
      },
    ],
  };
  const res = core.dfMergeReviewFeedback(existing, feedback);
  assert.equal(res.mergedCount, 1);
  assert.equal(res.conflictCount, 1);
  const patched = res.patches[0];
  assert.equal(patched.taken, "1967");
  assert.equal(patched.place, "Chinatown, Singapore");
  assert.deepEqual(Array.from(patched.people), ["Grandpa", "Uncle Tan"]);
  assert.equal(patched.df.verification, "conflict");
  assert.ok(patched.df.accounts.some((a) => a.speaker === "Aunt May" && a.text.includes("1968")));
  assert.ok(patched.df.accounts.some((a) => a.text.includes("Chinese New Year")));
});

test("dfBuildDrillIcs produces valid RFC 5545 calendar with 30d, 90d, and yearly drills", () => {
  const ics = core.dfBuildDrillIcs({ familyName: "Tan Heritage" });
  assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
  assert.ok(ics.includes("30-Day Handover ZIP SHA-256 Drill"));
  assert.ok(ics.includes("90-Day Cross-Device Restore Drill"));
  assert.ok(ics.includes("RRULE:FREQ=YEARLY"));
  assert.ok(ics.trimEnd().endsWith("END:VCALENDAR"));
});

test("OAIS Handover ZIP export round-trips with BagIt, Dublin Core, PREMIS, GEDCOM 7.0, and detects tampering", async () => {
  const peopleMap = new Map([
    [
      "Grandpa Tan",
      core.normPerson(
        {
          uuid: core.dfCreatePersonUuid(),
          displayName: "Grandpa Tan",
          birthYear: "1920",
          deathYear: "2005",
          birthPlace: "Xiamen",
          vitalStatus: "deceased_over_10y",
          zi: "文德",
          relations: [{ role: "子女", name: "Uncle Tan" }],
        },
        "Grandpa Tan",
      ),
    ],
    [
      "Uncle Tan",
      core.normPerson({ uuid: core.dfCreatePersonUuid(), displayName: "Uncle Tan", birthYear: "1950", vitalStatus: "living" }, "Uncle Tan"),
    ],
  ]);

  const rowsOverride = [
    {
      id: "p_ok",
      title: "Family Gathering",
      taken: "1972",
      place: "Singapore",
      people: ["Grandpa Tan"],
      story: "Confirmed family gathering.",
      memo: "",
      df: core.normDf(
        {
          verification: "confirmed",
          sensitivity: "public",
          language: "nan",
          contentOrigin: "human_authored",
          consent: { publicDisplay: true, aiProcessing: true, licenseType: "family_owned" },
        },
        "p_ok",
      ),
    },
    {
      id: "p_ai_draft",
      title: "AI Draft Story",
      taken: "1975",
      place: "Singapore",
      people: ["Uncle Tan"],
      story: "Draft summary",
      memo: "",
      df: core.normDf(
        {
          verification: "confirmed",
          sensitivity: "family",
          contentOrigin: "ai_assisted_draft",
          consent: { aiProcessing: true },
        },
        "p_ai_draft",
      ),
    },
    {
      id: "p_trashed",
      title: "Soft Deleted Photo",
      taken: "1980",
      place: "Singapore",
      people: [],
      story: "",
      memo: "",
      df: core.normDf({ deletedAt: "2026-12-22T00:00:00.000Z" }, "p_trashed"),
    },
  ];

  const stewardship = core.normStewardship({
    projectId: "tan-clan-pilot",
    familyName: "Tan Family 100-Year Archive",
    primaryCustodian: "Alice Tan",
    orgName: "DeepFamily CLG",
    orgUen: "202612345K",
    dpoEmail: "dpo@deepfamily.example",
    custodyLogs: [{ boxRef: "BOX-01", vendor: "Heritage Scan Pte Ltd", itemCount: 120, scannedCount: 120, status: "verified" }],
  });

  const exported = await core.dfBuildExportData({
    role: "owner",
    includeSealed: false,
    includePhotos: false,
    includeAudio: false,
    peopleMap,
    stewardship,
    rowsOverride,
  });

  // Soft-deleted photo excluded
  assert.equal(exported.manifest.readiness.totalPhotos, 2);
  assert.equal(exported.manifest.projectId, "tan-clan-pilot");

  // AI draft excluded from RAG indexable even when confirmed + aiProcessing
  const okChunk = exported.ragChunks.find((c) => c.chunk_id === "chunk-p_ok-main");
  const draftChunk = exported.ragChunks.find((c) => c.chunk_id === "chunk-p_ai_draft-main");
  assert.equal(okChunk.indexable, true);
  assert.equal(okChunk.language, "nan");
  assert.equal(draftChunk.indexable, false);

  // Verify ZIP round-trip & OAIS files
  const zipBlob = core.dfCreateZipBlob(exported.finalFiles);
  const verify = await core.dfVerifyHandoverZip(zipBlob);
  assert.equal(verify.ok, true);
  assert.equal(verify.passedFiles, verify.totalFiles);

  const map = await core.dfReadZipBlob(zipBlob);
  const dec = new TextDecoder();
  for (const required of [
    "OPEN_THIS_FIRST.txt",
    "COMPLIANCE_NOTICE.txt",
    "bagit.txt",
    "bag-info.txt",
    "manifest-sha256.txt",
    "tagmanifest-sha256.txt",
    "dublin_core.json",
    "premis_events.json",
    "family_tree.ged",
    "custody_log.json",
    "manifest.json",
  ]) {
    assert.ok(map.has(required), `Missing OAIS/BagIt file: ${required}`);
  }
  assert.ok(dec.decode(map.get("bagit.txt")).includes("BagIt-Version: 1.0"));
  assert.ok(dec.decode(map.get("family_tree.ged")).includes("2 VERS 7.0"));
  assert.ok(dec.decode(map.get("family_tree.ged")).includes("Grandpa Tan"));
  assert.ok(dec.decode(map.get("COMPLIANCE_NOTICE.txt")).includes("202612345K"));
  assert.ok(dec.decode(map.get("custody_log.json")).includes("Heritage Scan Pte Ltd"));

  // Tamper detection: modify one file's content without updating manifest
  const tamperedFiles = exported.finalFiles.map((f) =>
    f.path === "dublin_core.json" ? { ...f, content: f.content + " " } : f,
  );
  const tamperedZip = core.dfCreateZipBlob(tamperedFiles);
  const badVerify = await core.dfVerifyHandoverZip(tamperedZip);
  assert.equal(badVerify.ok, false);
  assert.ok(badVerify.mismatches.some((m) => m.path === "dublin_core.json"));
});
