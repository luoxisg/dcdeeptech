import "fake-indexeddb/auto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { openDrafts } from "../../dfplan/src/adapters/recording-drafts.mjs";
test("interrupted chunks survive reopening, stay isolated and reset clears them", async () => {
  const a = await openDrafts("one");
  for (let i = 0; i < 15; i++)
    await a.append(
      "clip",
      i,
      new Blob([String(i)], { type: "audio/webm" }),
      "2026-01-01",
    );
  a.close();
  const b = await openDrafts("one"),
    c = await openDrafts("two");
  const [clip] = await b.read();
  assert.equal(await clip.blob.text(), "01234567891011121314");
  assert.ok(clip.incomplete);
  assert.deepEqual(await c.read(), []);
  await b.complete({ ...clip, incomplete: false, note: "reviewed" });
  assert.equal((await b.read())[0].note, "reviewed");
  await b.clear();
  assert.deepEqual(await b.read(), []);
  b.close();
  c.close();
});
