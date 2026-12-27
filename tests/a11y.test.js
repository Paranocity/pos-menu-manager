/* Roving-tabindex tests for the Menu / Inventory action tables.
   Pure navigation logic is unit-tested via the exported helpers;
   the DOM wiring (one Tab stop per table, aria labels, hints) is
   guarded with static assertions, matching tests/pwa.test.js.
   Run from the repo root:  node --test */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { TABLE_NAV_KEYS, tableNavTarget, resolveRovingStop } = require("../app.js");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

/* 3 rows x 4 actions (Add/Edit/86/Delete); row 1's Add is disabled,
   as on an 86'd menu item. */
const MENU = [
  [true, true, true, true],
  [false, true, true, true],
  [true, true, true, true],
];
const nav = (row, col, key, opts) => tableNavTarget(MENU, row, col, key, opts);

test("TABLE_NAV_KEYS covers arrows, Home/End and PageUp/PageDown", () => {
  assert.deepEqual([...TABLE_NAV_KEYS].sort(), [
    "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp",
    "End", "Home", "PageDown", "PageUp",
  ]);
});

test("ArrowRight/Left walk actions, wrap rows, and skip disabled", () => {
  assert.deepEqual(nav(0, 0, "ArrowRight"), [0, 1]);
  assert.deepEqual(nav(0, 3, "ArrowRight"), [1, 1]); // wraps, skips disabled Add
  assert.deepEqual(nav(1, 1, "ArrowLeft"), [0, 3]); // wraps back, skips disabled Add
  assert.deepEqual(nav(2, 1, "ArrowLeft"), [2, 0]);
  assert.equal(nav(2, 3, "ArrowRight"), null); // table edge: no wrap-around
  assert.equal(nav(0, 0, "ArrowLeft"), null);
});

test("ArrowUp/Down keep the action column, nearest enabled if disabled", () => {
  assert.deepEqual(nav(0, 2, "ArrowDown"), [1, 2]);
  assert.deepEqual(nav(2, 0, "ArrowUp"), [1, 1]); // Add disabled -> Edit
  assert.deepEqual(nav(1, 1, "ArrowDown"), [2, 1]);
  assert.equal(nav(0, 0, "ArrowUp"), null);
  assert.equal(nav(2, 0, "ArrowDown"), null);
  // Tie between two enabled neighbours prefers the right-hand action.
  const tie = [[true, true, true], [true, false, true]];
  assert.deepEqual(tableNavTarget(tie, 0, 1, "ArrowDown"), [1, 2]);
  // A row with no enabled action at all is not entered.
  const dead = [[true, true], [false, false]];
  assert.equal(tableNavTarget(dead, 0, 0, "ArrowDown"), null);
});

test("Home/End go to the row edge; Ctrl+Home/End to the table edge", () => {
  assert.deepEqual(nav(1, 3, "Home"), [1, 1]); // first enabled, not disabled Add
  assert.deepEqual(nav(1, 1, "End"), [1, 3]);
  assert.deepEqual(nav(1, 1, "Home", { ctrlKey: true }), [0, 0]);
  assert.deepEqual(nav(0, 0, "End", { ctrlKey: true }), [2, 3]);
  assert.deepEqual(nav(0, 0, "Home"), [0, 0]); // clamps: may return current cell
});

test("PageUp/PageDown jump 10 rows by default and clamp to the table", () => {
  const tall = Array.from({ length: 55 }, () => [true, true, true]);
  assert.deepEqual(tableNavTarget(tall, 0, 1, "PageDown"), [10, 1]);
  assert.deepEqual(tableNavTarget(tall, 50, 1, "PageDown"), [54, 1]);
  assert.deepEqual(tableNavTarget(tall, 54, 1, "PageDown"), [54, 1]); // clamped
  assert.deepEqual(tableNavTarget(tall, 25, 2, "PageUp"), [15, 2]);
  assert.deepEqual(tableNavTarget(tall, 3, 2, "PageUp"), [0, 2]);
  assert.deepEqual(tableNavTarget(tall, 0, 0, "PageDown", { pageSize: 5 }), [5, 0]);
  // Landing column disabled -> nearest enabled, same as ArrowDown.
  assert.deepEqual(nav(2, 0, "PageUp"), [0, 0]);
  assert.deepEqual(tableNavTarget(MENU, 0, 0, "PageDown", { pageSize: 1 }), [1, 1]);
});

test("tableNavTarget rejects invalid input instead of throwing", () => {
  assert.equal(tableNavTarget([], 0, 0, "ArrowDown"), null);
  assert.equal(tableNavTarget(null, 0, 0, "ArrowDown"), null);
  assert.equal(tableNavTarget("nope", 0, 0, "ArrowDown"), null);
  assert.equal(nav(3, 0, "ArrowDown"), null); // row out of range
  assert.equal(nav(-1, 0, "ArrowDown"), null);
  assert.equal(nav(0, -1, "ArrowRight"), null);
  assert.equal(nav(0.5, 0, "ArrowDown"), null);
  assert.equal(nav(0, 0, "Tab"), null); // unhandled key stays native
  assert.equal(nav(0, 0, "Enter"), null);
  assert.equal(tableNavTarget([[false]], 0, 0, "Home", { ctrlKey: true }), null);
});

/* resolveRovingStop: which button holds the table's one Tab stop. */
const ITEMS = [
  { id: 1, available: false },
  { id: 2, available: true },
  { id: 3, available: true },
];
const ACTIONS = ["menu-add", "menu-edit", "menu-toggle", "menu-delete"];
const enabled = (item, action) => action !== "menu-add" || item.available;
const stop = (preferred, items = ITEMS) =>
  resolveRovingStop(items, ACTIONS, enabled, preferred);

test("resolveRovingStop defaults to the first enabled action", () => {
  // First row is 86'd, so its disabled Add cannot hold the Tab stop.
  assert.deepEqual(stop(null), { id: "1", action: "menu-edit" });
  assert.deepEqual(stop(undefined, []), null);
  assert.deepEqual(
    resolveRovingStop(ITEMS, ACTIONS, () => false, null), null);
});

test("resolveRovingStop keeps the remembered stop across re-renders", () => {
  assert.deepEqual(stop({ id: "3", action: "menu-delete" }),
    { id: "3", action: "menu-delete" });
  assert.deepEqual(stop({ id: 2, action: "menu-add" }),
    { id: "2", action: "menu-add" }); // numeric/string ids both match
});

test("resolveRovingStop falls back within the row, then to the table", () => {
  // Remembered Add became disabled (item 86'd): same row, first enabled.
  assert.deepEqual(stop({ id: "1", action: "menu-add" }),
    { id: "1", action: "menu-edit" });
  // Remembered row filtered out / deleted: first enabled in the table.
  assert.deepEqual(stop({ id: "99", action: "menu-edit" }),
    { id: "1", action: "menu-edit" });
  // Unknown remembered action: same row, first enabled.
  assert.deepEqual(stop({ id: "2", action: "bogus" }),
    { id: "2", action: "menu-add" });
  assert.equal(resolveRovingStop(null, ACTIONS, enabled, null), null);
  assert.equal(resolveRovingStop(ITEMS, null, enabled, null), null);
});

/* ----- Static wiring guards ----- */

test("Menu/Inventory wrappers are not Tab stops; hints describe the keys", () => {
  const html = read("index.html");
  // The roving button inside is the table's one Tab stop; a focusable
  // scroll wrapper would add a second, dead stop before it.
  assert.ok(!/<div class="table-wrap" tabindex/.test(html),
    "menu table-wrap must not be a Tab stop");
  assert.ok(!/id="inventory-wrap" tabindex/.test(html),
    "inventory wrap must not be a Tab stop");
  assert.match(html, /id="menu-table-hint"/);
  assert.match(html, /id="inventory-table-hint"/);
  assert.match(html, /<table class="data-table" aria-label="Menu items" aria-describedby="menu-table-hint">/);
  // Dashboard's recent-checks table has no focusable rows, so its
  // scroll region keeps its Tab stop.
  assert.match(html, /id="dash-recent" tabindex="0"/);
});

test("every Menu/Inventory row action is roving with a named aria-label", () => {
  const js = read("app.js");
  assert.equal((js.match(/data-roving="menu"/g) || []).length, 4);
  assert.equal((js.match(/data-roving="inventory"/g) || []).length, 3);
  for (const action of ["menu-add", "menu-edit", "menu-toggle", "menu-delete",
    "stock-dec", "stock-inc", "stock-restock"]) {
    assert.match(js, new RegExp(`data-action="${action}"[^>]*tabindex="\\$\\{tab\\(item, "${action}"\\)\\}"`),
      `${action} must take its tabindex from the roving stop`);
  }
  // Repeated "Add/Edit/Delete/Restock" buttons are named per item.
  for (const label of ["Add ${escapeHtml(item.name)} to check",
    "Edit ${escapeHtml(item.name)}", "Delete ${escapeHtml(item.name)}",
    "Restock ${escapeHtml(item.name)}",
    "Decrease stock of ${escapeHtml(item.name)}",
    "Increase stock of ${escapeHtml(item.name)}"]) {
    assert.ok(js.includes(`aria-label="${label}"`) || js.includes(label),
      `missing aria-label: ${label}`);
  }
  assert.match(js, /aria-label="Inventory" aria-describedby="inventory-table-hint"/);
  // Hints hide with an empty table, where there is no Tab stop to reach.
  assert.match(js, /\$\("menu-table-hint"\)\.hidden = visible\.length === 0/);
  assert.match(js, /\$\("inventory-table-hint"\)\.hidden = sorted\.length === 0/);
});

test("keyboard handler and focus tracking are wired for roving tables", () => {
  const js = read("app.js");
  assert.match(js, /TABLE_NAV_KEYS\.includes\(event\.key\)/);
  assert.match(js, /tableNavTarget\(/);
  assert.match(js, /addEventListener\("focusin"/);
  assert.match(js, /function setRovingStop\(btn\)/);
  assert.match(js, /function rovingFocusFallback\(desc\)/);
  // Focus restore must never land on another row's Delete.
  assert.match(js, /desc\.action !== "menu-delete"/);
});

test("44px targets and localStorage keys are unchanged", () => {
  const css = read("style.css");
  assert.match(css, /\.btn \{[^}]*min-height: 44px/);
  assert.match(css, /\.qty-stepper button \{\s*width: 44px; height: 44px;/);
  assert.match(css, /\.data-table tbody tr:focus-within/);
  const js = read("app.js");
  const keysBlock = js.match(/const KEYS = \{([\s\S]*?)\};/)[1];
  const keys = [...new Set([...keysBlock.matchAll(/"(pos-[a-z0-9-]+)"/g)].map((m) => m[1]))].sort();
  assert.deepEqual(keys, [
    "pos-audit", "pos-demo-seeded-v1", "pos-kitchen-v1", "pos-menu-items-v4",
    "pos-open-checks-v1", "pos-sales", "pos-settings-v1", "pos-zreports-v1",
  ]);
});

test("Darkweb QA: responsive wrap + Menu Tab-out destination", () => {
  const css = read("style.css"), html = read("index.html"), js = read("app.js");
  assert.match(css, /\.check-line-main \{ flex: 1 1 150px/);
  assert.match(css, /\.check-line-name \{[^}]*overflow-wrap: normal; word-break: normal/);
  assert.doesNotMatch(css, /\.item-title \{[^}]*overflow-wrap: anywhere/);
  assert.match(css, /\.inventory-table \.qty-stepper \{ display: flex; flex-wrap: wrap; width: 92px/);
  assert.match(css, /stock-restock"\] \{ flex: 1 1 100%/);
  assert.match(js, /data-table inventory-table/);
  // After the Menu table there are no other visible focusables in the
  // view (later views are hidden), so Tab-out gets a focus-revealed
  // link back to menu search instead of leaving the page invisibly.
  const tableAt = html.indexOf('id="items-body"');
  const backAt = html.indexOf('href="#search">Back to menu search');
  assert.ok(backAt > tableAt, "back-to-search link follows menu table");
  assert.match(html, /class="skip-link skip-link-inline" href="#search"/);
});
