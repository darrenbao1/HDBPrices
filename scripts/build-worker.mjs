import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

// Bind the HTML and Vite's hashed bundles to one service worker revision.
const files = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== "sw.js")
  .map((entry) =>
    (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").slice(4),
  )
  .sort();
const source = await readFile("scripts/service-worker.js", "utf8");
const hash = createHash("sha256").update(source);
for (const file of files)
  hash.update(file).update(await readFile("dist" + file));
const version = hash.digest("hex").slice(0, 16);
const assets = files.map((path) => (path === "/index.html" ? "/" : path));
await writeFile(
  "dist/sw.js",
  "const revision=" +
    JSON.stringify(version) +
    ", assets=" +
    JSON.stringify(assets) +
    ";\n" +
    source,
);
