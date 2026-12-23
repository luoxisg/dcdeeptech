import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, join, basename } from "node:path";
import { createHash } from "node:crypto";
const source = resolve(process.argv[2]),
  out = resolve(process.argv[3]);
const read = (file) => readFile(join(source, file), "utf8");
let html = await read("index.html");
const registry = JSON.parse(
  html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1],
).imports;
await mkdir(out, { recursive: true });
const images = new Map();
for (const file of ["seal.svg", "heritage-tree.svg"]) {
  const body = await read("assets/" + file);
  const name = file.replace(
    ".svg",
    "-" + createHash("sha256").update(body).digest("hex").slice(0, 12) + ".svg",
  );
  await writeFile(join(out, name), body);
  images.set("./assets/" + file, "./" + name);
}
const replaceAssets = (text) =>
  [...images].reduce((s, [from, to]) => s.replaceAll(from, to), text);
async function bundle(entry, options = {}) {
  const result = await build({
    absWorkingDir: source,
    entryNames: "[name]-[hash]",
    outdir: out,
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2022",
    metafile: true,
    ...(entry ? { entryPoints: [entry] } : {}),
    ...options,
  });
  return "./" + basename(Object.keys(result.metafile.outputs)[0]);
}
const worker = await bundle("src/adapters/local-asr-worker.mjs");
const main = await bundle("src/app.mjs", {
  plugins: [
    {
      name: "assets",
      setup(ctx) {
        ctx.onLoad({ filter: /\.mjs$/ }, async ({ path }) => ({
          contents: replaceAssets(await readFile(path, "utf8")),
          loader: "js",
        }));
      },
    },
  ],
});
const css = await bundle(null, {
  stdin: {
    sourcefile: "styles.css",
    loader: "css",
    resolveDir: source,
    contents: ["main", "interview", "voice"]
      .map((name) => '@import "./styles/' + name + '.css";')
      .join("\n"),
  },
});
const runtime = "@deepfamily/whisper-runtime";
const imports = {
  "./src/adapters/local-asr-worker.mjs": worker,
  [runtime]: registry[runtime],
};
html = replaceAssets(html)
  .replace(/<link rel="stylesheet"[^>]+>\s*/g, "")
  .replace(
    /<script type="importmap">[\s\S]*?<\/script>/,
    `<link rel="stylesheet" href="${css}">\n<script type="importmap">${JSON.stringify({ imports })}</script>`,
  )
  .replace(
    '<script type="module">import "./src/app.mjs";</script>',
    `<script type="module" src="${main}"></script>`,
  );
if (
  !html.includes(main) ||
  !html.includes(css) ||
  !html.includes(worker) ||
  !imports[runtime]
)
  throw Error("Missing asset reference");
await writeFile(join(out, "index.html"), html);
