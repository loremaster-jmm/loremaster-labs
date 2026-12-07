/*
  scripts/build-site.js
  What this file is: gathers the web files that go online into dist/.
  What it does: copies the launcher (index.html, 404.html), shared styles,
  and each project's apps/ and data/ folders, keeping the same folder layout
  so every relative link still works. Nothing is compiled. One thing is
  filled in: the map service key, from the MAPBOX_TOKEN build variable.
  Why a copy instead of publishing the repo root: only files meant for the
  web go online. Docs, tooling and installed packages stay private.
  Run it with: npm run build:site (hosting runs it automatically on deploy).
*/
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "dist";

// ---------- Start clean ----------
rmSync(OUT, { recursive: true, force: true });

// ---------- Repo-level pages and shared styles ----------
const copy = (path) => cpSync(path, join(OUT, path), { recursive: true });
["index.html", "404.html", "shared/styles"].forEach(copy);

// ---------- Each project's apps/ and data/ ----------
// Why skip README.md: those are for developers, not for the website.
const skipReadmes = (source) => !source.endsWith("README.md");
for (const project of readdirSync("projects", { withFileTypes: true })) {
  if (!project.isDirectory()) continue;
  for (const folder of ["apps", "data"]) {
    const path = join("projects", project.name, folder);
    if (existsSync(path)) cpSync(path, join(OUT, path), { recursive: true, filter: skipReadmes });
  }
}

// ---------- Fill in the map service key ----------
// Why at deploy time: GitHub blocks keys committed to the repo, so the key
// lives in the hosting build settings (MAPBOX_TOKEN) and only goes into dist/.
const token = process.env.MAPBOX_TOKEN ?? "";
for (const project of readdirSync(join(OUT, "projects"))) {
  const configPath = join(OUT, "projects", project, "data", "app-config.json");
  if (!existsSync(configPath)) continue;
  const config = JSON.parse(readFileSync(configPath, "utf8"));
  if (!("mapboxToken" in config)) continue;
  config.mapboxToken = token;
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
  if (!token) console.warn(`No MAPBOX_TOKEN set: ${project} map will show its list only.`);
}

console.log(`Site files copied to ${OUT}/`);
