/* Static tests for the PWA shell: manifest, service worker, icons and
   their wiring in index.html. No browser needed — these guard the
   relative-path rules GitHub Pages project sites depend on. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const exists = (name) => fs.existsSync(path.join(root, name));

test("manifest is valid, relative-scoped for the Pages subpath, and branded", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.name, "POS Menu Manager");
  assert.ok(manifest.short_name);
  // Relative start_url/scope/id: an absolute "/" would escape the
  // /pos-menu-manager/ project subpath on GitHub Pages.
  assert.equal(manifest.start_url, ".");
  assert.equal(manifest.scope, ".");
  assert.equal(manifest.id, ".");
  assert.equal(manifest.display, "standalone");
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  assert.ok(manifest.icons.length >= 2);
  for (const icon of manifest.icons) {
    assert.ok(!icon.src.startsWith("/"), `icon src must be relative: ${icon.src}`);
    assert.ok(exists(icon.src), `icon file missing: ${icon.src}`);
    assert.ok(icon.sizes && icon.type, `icon needs sizes+type: ${icon.src}`);
  }
  assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
  assert.ok(manifest.icons.some((i) => i.type === "image/svg+xml" && i.sizes === "any"));
});

test("service worker precaches only files that exist, cleans old caches, guards fetch", () => {
  const sw = read("sw.js");
  assert.match(sw, /CACHE_NAME\s*=\s*"pos-menu-manager-v\d+"/);
  const shellBlock = sw.match(/const SHELL = \[([\s\S]*?)\];/)[1];
  const entries = [...shellBlock.matchAll(/"(\.\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(entries.length >= 5);
  for (const entry of entries) {
    const file = entry === "./" ? "index.html" : entry.slice(2);
    assert.ok(exists(file), `precached file missing: ${entry}`);
  }
  for (const must of ["./index.html", "./style.css", "./app.js", "./manifest.webmanifest"]) {
    assert.ok(entries.includes(must), `shell must precache ${must}`);
  }
  assert.match(sw, /addEventListener\("install"/);
  assert.match(sw, /addEventListener\("activate"/);
  assert.match(sw, /caches\.delete/); // old-cache cleanup
  assert.match(sw, /addEventListener\("fetch"/);
  assert.match(sw, /request\.method !== "GET"/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  // No API exists to cache; the worker must not invent one.
  assert.ok(!sw.includes("/api/"));
});

test("index.html links the manifest and registers the worker guarded + relative", () => {
  const html = read("index.html");
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<meta name="theme-color" content="#[0-9a-f]{6}">/i);
  assert.match(html, /"serviceWorker" in navigator/);
  assert.match(html, /navigator\.serviceWorker\.register\("sw\.js"\)\.catch\(/);
  assert.ok(!html.includes('register("/sw.js")'), "SW path must stay relative");
  assert.match(html, /id="net-status"/); // online/offline indicator
});

test("icon.svg is a self-contained brand mark", () => {
  const svg = read("icon.svg");
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes("#0b1220")); // ink background
  assert.ok(svg.includes("#38bdf8")); // sky P
  assert.ok(!svg.includes("http://") && !svg.includes("https://") ||
    svg.includes("www.w3.org/2000/svg")); // no external assets
});
