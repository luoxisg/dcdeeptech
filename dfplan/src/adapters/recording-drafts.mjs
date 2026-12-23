import { recordingExtension } from "../domain/recording-model.mjs";
export async function openDrafts(scope) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("dfplan-audio", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("chunks");
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("blocked"));
    request.onsuccess = () => resolve(request.result);
  });
  db.onversionchange = () => db.close();
  const range = IDBKeyRange.bound([scope], [scope, []]);
  async function run(mode, op) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("chunks", mode);
      tx.onabort = () => reject(tx.error);
      const req = op(tx.objectStore("chunks"));
      tx.oncomplete = () => resolve(req?.result);
    });
  }
  return {
    close: () => db.close(),
    append: (id, index, blob, startedAt) =>
      run("readwrite", (store) =>
        store.put({ id, index, blob, startedAt }, [scope, id, index]),
      ),
    complete: ({ url, ...clip }) =>
      run("readwrite", (store) => {
        store.delete(IDBKeyRange.bound([scope, clip.id], [scope, clip.id, []]));
        return store.put({ id: clip.id, clip }, [scope, clip.id, 0]);
      }),
    clear: () => run("readwrite", (store) => store.delete(range)),
    async read() {
      const groups = new Map();
      for (const row of await run("readonly", (store) => store.getAll(range))) {
        if (!groups.has(row.id)) groups.set(row.id, []);
        groups.get(row.id).push(row);
      }
      return [...groups.values()]
        .map((rows) => {
          const { id, startedAt, clip, blob } = rows[0];
          if (clip) return clip;
          const mime = blob.type || "audio/webm";
          return {
            id,
            startedAt,
            round: 0,
            prompt: [
              "中断的访谈，请检查回放",
              "Interrupted interview, check playback",
            ],
            mime,
            filename: "Interview-" + id + "." + recordingExtension(mime),
            blob: new Blob(
              rows.map((r) => r.blob),
              { type: mime },
            ),
            incomplete: true,
            duration: 0,
            transcript: "",
            note: "",
            downloadRequested: false,
          };
        })
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    },
  };
}
