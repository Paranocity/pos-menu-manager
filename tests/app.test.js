/* Unit tests for the pure logic in app.js.
   Zero dependencies: Node's built-in test runner + assert.
   Run from the repo root:  node --test
   app.js is require()-able in Node: browser init is guarded and the
   storage adapter no-ops without localStorage. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../app.js");
const {
  SAMPLE, DEFAULT_SETTINGS, round2, clamp, money, escapeHtml,
  store, isRecord, asArray, normalizeSettings,
  normalizeItem, normalizeSale, normalizeAudit, normalizeCheck, normalizeTicket,
  isHappyHour, priceFor, parseModifiers, computeTotals, summarize, reportingMetrics,
  parseCSV, toCSV, buildDemoSales,
} = app;

/* ---------- Sample data & utilities ---------- */

test("sample menu has 55 items with unique ids and SKUs", () => {
  assert.equal(SAMPLE.length, 55);
  assert.equal(new Set(SAMPLE.map((i) => i.id)).size, 55);
  assert.equal(new Set(SAMPLE.map((i) => i.sku)).size, 55);
});

test("round2 / clamp / money / escapeHtml basics", () => {
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(2.675), 2.68);
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(clamp(-5, 0, 100), 0);
  assert.equal(clamp("junk", 0, 100), 0);
  assert.equal(money(12.5), "$12.50");
  assert.equal(escapeHtml(`<a href="x">'&'</a>`),
    "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

/* ---------- computeTotals: tax / tip / discount / split ---------- */

test("computeTotals applies tax and tip to the subtotal", () => {
  const t = computeTotals([{ unitPrice: 10, qty: 2 }],
    { discountPct: 0, tipPct: 20, taxRate: 10 });
  assert.deepEqual(t, { subtotal: 20, discount: 0, tax: 2, tip: 4, total: 26 });
});

test("computeTotals takes discount first; tax and tip use the discounted base", () => {
  // 2 x 14.99 + 3.49 = 33.47; 10% off = 3.35; taxable 30.12;
  // tax 8.375% = 2.52; tip 18% = 5.42; total 38.06.
  const t = computeTotals(
    [{ unitPrice: 14.99, qty: 2 }, { unitPrice: 3.49, qty: 1 }],
    { discountPct: 10, tipPct: 18, taxRate: DEFAULT_SETTINGS.taxRate });
  assert.deepEqual(t, { subtotal: 33.47, discount: 3.35, tax: 2.52, tip: 5.42, total: 38.06 });
});

test("computeTotals: 100% discount (comp) zeroes tax, tip and total", () => {
  const t = computeTotals([{ unitPrice: 32.99, qty: 1 }],
    { discountPct: 100, tipPct: 18, taxRate: 8.375 });
  assert.deepEqual(t, { subtotal: 32.99, discount: 32.99, tax: 0, tip: 0, total: 0 });
});

test("computeTotals clamps out-of-range discount, tip and tax rate", () => {
  const t = computeTotals([{ unitPrice: 100, qty: 1 }],
    { discountPct: 150, tipPct: 150, taxRate: 100 });
  // discount clamps to 100% -> everything else is 0
  assert.equal(t.discount, 100);
  assert.equal(t.total, 0);
  const t2 = computeTotals([{ unitPrice: 100, qty: 1 }],
    { discountPct: -10, tipPct: 200, taxRate: 100 });
  // discount floor 0, tip cap 100%, tax cap 25%
  assert.deepEqual(t2, { subtotal: 100, discount: 0, tax: 25, tip: 100, total: 225 });
});

test("computeTotals with no lines is all zeroes; defaults use the default tax rate", () => {
  assert.deepEqual(computeTotals([]),
    { subtotal: 0, discount: 0, tax: 0, tip: 0, total: 0 });
  const t = computeTotals([{ unitPrice: 100, qty: 1 }]);
  assert.equal(t.tax, 8.38); // 8.375% of 100, rounded
  assert.equal(t.tip, 0);
});

test("split: per-person share is the rounded total divided by the split count", () => {
  // Split itself lives on the check (rendered as round2(total / split));
  // computeTotals has no split parameter.
  const t = computeTotals([{ unitPrice: 10, qty: 3 }],
    { discountPct: 0, tipPct: 0, taxRate: 0 });
  assert.equal(t.total, 30);
  assert.equal(round2(t.total / 3), 10);
  assert.equal(round2(t.total / 7), 4.29);
});

/* ---------- Happy hour ---------- */

const at = (hour) => new Date(2026, 0, 15, hour, 30);

test("isHappyHour is on inside the default 4-6 PM window, off outside", () => {
  assert.equal(isHappyHour(at(15), DEFAULT_SETTINGS), false);
  assert.equal(isHappyHour(at(16), DEFAULT_SETTINGS), true);
  assert.equal(isHappyHour(at(17), DEFAULT_SETTINGS), true);
  assert.equal(isHappyHour(at(18), DEFAULT_SETTINGS), false); // end is exclusive
  assert.equal(isHappyHour(at(9), DEFAULT_SETTINGS), false);
});

test("isHappyHour supports windows that wrap past midnight", () => {
  const settings = { ...DEFAULT_SETTINGS, happyStart: 22, happyEnd: 2 };
  assert.equal(isHappyHour(at(23), settings), true);
  assert.equal(isHappyHour(at(1), settings), true);
  assert.equal(isHappyHour(at(2), settings), false);
  assert.equal(isHappyHour(at(12), settings), false);
});

test("isHappyHour manual override wins over the clock", () => {
  assert.equal(isHappyHour(at(9), DEFAULT_SETTINGS, true), true);
  assert.equal(isHappyHour(at(17), DEFAULT_SETTINGS, false), false);
  assert.equal(isHappyHour(at(17), DEFAULT_SETTINGS, null), true);
});

test("priceFor applies the happy-hour discount to Drinks and Appetizers only", () => {
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "cafe", true), 7.5);
  assert.equal(priceFor({ price: 12.49, category: "Appetizers" }, "cafe", true), 9.37);
  assert.equal(priceFor({ price: 14.99, category: "Entrees" }, "cafe", true), 14.99);
  assert.equal(priceFor({ price: 5.99, category: "Sides" }, "cafe", true), 5.99);
  assert.equal(priceFor({ price: 7.99, category: "Desserts" }, "cafe", true), 7.99);
  assert.equal(priceFor({ price: 11.99, category: "Breakfast" }, "cafe", true), 11.99);
});

test("priceFor outside happy hour charges full menu price", () => {
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "cafe", false), 10);
  assert.equal(priceFor({ price: 10, category: "Drinks" }), 10); // defaults: cafe, no happy
});

test("priceFor honors a custom happy-hour discount and clamps it at 90%", () => {
  const half = { ...DEFAULT_SETTINGS, happyDiscount: 50 };
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "cafe", true, half), 5);
  const extreme = { ...DEFAULT_SETTINGS, happyDiscount: 500 };
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "cafe", true, extreme), 1);
});

/* ---------- Outlet pricing ---------- */

test("priceFor outlet multipliers: Cafe base, Steakhouse +15%, Bar -10%", () => {
  const burger = { price: 14.99, category: "Entrees" };
  assert.equal(priceFor(burger, "cafe", false), 14.99);
  assert.equal(priceFor(burger, "steakhouse", false), 17.24); // 14.99 * 1.15
  assert.equal(priceFor(burger, "bar", false), 13.49);        // 14.99 * 0.90
});

test("priceFor combines outlet multiplier with happy hour, and rounds to cents", () => {
  // 10.00 * 1.15 * 0.75 = 8.625 -> 8.63
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "steakhouse", true), 8.63);
  // 10.00 * 0.90 * 0.75 = 6.75
  assert.equal(priceFor({ price: 10, category: "Drinks" }, "bar", true), 6.75);
});

test("priceFor falls back to base price for an unknown outlet", () => {
  assert.equal(priceFor({ price: 10, category: "Entrees" }, "patio", false), 10);
  assert.equal(priceFor({ price: 10, category: "Entrees" }, undefined, false), 10);
});

/* ---------- Modifiers ---------- */

test("parseModifiers extracts +$ extras and keeps free modifiers at 0", () => {
  assert.deepEqual(parseModifiers("Add cheese +1.50, No onions, Extra sauce +0.75"), [
    { label: "Add cheese +1.50", extra: 1.5 },
    { label: "No onions", extra: 0 },
    { label: "Extra sauce +0.75", extra: 0.75 },
  ]);
  assert.deepEqual(parseModifiers(""), []);
  assert.deepEqual(parseModifiers(null), []);
});

/* ---------- CSV round-trip ---------- */

test("toCSV/parseCSV round-trip quoted commas, quotes and newlines", () => {
  const rows = [
    ["Name", "Category", "Price", "Modifiers"],
    ["Cheeseburger", "Entrees", "14.99", "Add cheese +1.50, No onions"],
    ['Chef\'s "Special"', "Entrees", "19.99", "Line one\nLine two"],
    ["Iced Tea", "Drinks", "3.49", ""],
  ];
  assert.deepEqual(parseCSV(toCSV(rows)), rows);
});

test("parseCSV handles unquoted fields, CRLF, BOM and blank lines", () => {
  assert.deepEqual(parseCSV("a,b,c\r\n1,2,3\r\n"), [["a", "b", "c"], ["1", "2", "3"]]);
  assert.deepEqual(parseCSV("\uFEFFa,b\n\n1,2\n"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseCSV(""), []);
});

test("parseCSV reads embedded double-quotes inside quoted fields", () => {
  assert.deepEqual(parseCSV('"say ""hi""",x'), [['say "hi"', "x"]]);
});

test("toCSV quotes every cell and renders null/undefined as empty", () => {
  assert.equal(toCSV([["a,b", null, undefined, 5]]), '"a,b","","","5"');
});

/* ---------- Legacy sale normalization ---------- */

test("normalizeSale upgrades a legacy { total, items, at } record", () => {
  const sale = normalizeSale({ total: 20, items: ["Cheeseburger", "Soda"], at: "2026-01-01T12:00:00.000Z" });
  assert.equal(sale.legacy, true);
  assert.equal(sale.total, 20);
  assert.equal(sale.at, "2026-01-01T12:00:00.000Z");
  // Money detail the legacy shape never had stays null, not invented.
  assert.equal(sale.subtotal, null);
  assert.equal(sale.tax, null);
  assert.equal(sale.tip, null);
  assert.equal(sale.discount, null);
  assert.equal(sale.payment, null);
  assert.equal(sale.outlet, "cafe");
  assert.deepEqual(sale.lines, [
    { name: "Cheeseburger", category: "Uncategorized", qty: 1, unitPrice: null },
    { name: "Soda", category: "Uncategorized", qty: 1, unitPrice: null },
  ]);
  assert.ok(sale.id);
});

test("normalizeSale passes modern records (with lines) through untouched", () => {
  const modern = {
    id: "abc", at: "2026-01-01T12:00:00.000Z", total: 38.06,
    lines: [{ name: "Cheeseburger", category: "Entrees", qty: 2, unitPrice: 14.99 }],
  };
  assert.strictEqual(normalizeSale(modern), modern);
});

test("normalizeSale tolerates missing fields and non-object records", () => {
  for (const bad of [null, undefined, "junk", 42, ["Cheeseburger"]]) {
    const sale = normalizeSale(bad);
    assert.equal(sale.legacy, true);
    assert.equal(sale.total, 0);
    assert.deepEqual(sale.lines, []);
    assert.ok(!Number.isNaN(new Date(sale.at).getTime()));
  }
  const noItems = normalizeSale({ total: 9.99 });
  assert.deepEqual(noItems.lines, []);
  assert.equal(noItems.total, 9.99);
});

/* ---------- Item normalization & corrupted shapes ---------- */

test("normalizeItem fills defaults for a legacy minimal item", () => {
  const item = normalizeItem({ id: 7, name: "Soup", category: "Appetizers", price: 8.99, sku: "app-007" }, 0);
  assert.equal(item.id, 7);
  assert.equal(item.sku, "APP-007"); // uppercased
  assert.equal(item.available, true);
  assert.equal(item.station, "Fryer"); // category default
  assert.match(item.modifiers, /ranch/); // category default modifiers
  assert.equal(item.stock, 5); // deterministic seed at idx 0
  assert.equal(item.favorite, false);
});

test("normalizeItem never overwrites saved user values", () => {
  const item = normalizeItem({
    id: "x", name: "Custom", category: "Entrees", price: 1.234, sku: "C-1",
    available: false, modifiers: "My mods", station: "Bar", stock: 3, favorite: true,
  });
  assert.equal(item.price, 1.23);
  assert.equal(item.available, false);
  assert.equal(item.modifiers, "My mods");
  assert.equal(item.station, "Bar");
  assert.equal(item.stock, 3);
  assert.equal(item.favorite, true);
});

test("normalizeItem handles non-objects safely (null/string/number/array)", () => {
  for (const bad of [null, undefined, "Cheeseburger", 42, ["Cheeseburger"], true]) {
    const item = normalizeItem(bad);
    assert.equal(item.name, "Unnamed item");
    assert.equal(item.category, "Entrees");
    assert.equal(item.price, 0);
    assert.equal(item.available, true);
    assert.ok(item.id);
    assert.ok(Number.isFinite(item.stock));
  }
});

test("normalizeItem clamps negative prices and repairs bad station/stock", () => {
  const item = normalizeItem({ name: "X", category: "Drinks", price: -5, station: "Moon", stock: "lots" }, 1);
  assert.equal(item.price, 0);
  assert.equal(item.station, "Bar"); // Drinks default
  assert.equal(item.stock, 12); // deterministic seed at idx 1: 5 + 7
});

test("asArray / isRecord guard persisted collection shapes", () => {
  assert.deepEqual(asArray([1, 2]), [1, 2]);
  for (const bad of [null, undefined, {}, "junk", 42, true]) {
    assert.deepEqual(asArray(bad), []);
  }
  assert.equal(isRecord({}), true);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord(null), false);
  assert.equal(isRecord("x"), false);
});

test("normalizeSettings falls back to defaults for corrupted settings", () => {
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings("junk"), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings([1, 2]), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({ taxRate: "lots", happyStart: 99, lastZAt: 5 }), {
    ...DEFAULT_SETTINGS, happyStart: 23, // clamped into 0-23
  });
});

test("normalizeSettings preserves valid saved settings", () => {
  const saved = {
    taxRate: 7.5, happyStart: 15, happyEnd: 19, happyDiscount: 30,
    lowStock: 5, lastZAt: "2026-01-01T00:00:00.000Z",
  };
  assert.deepEqual(normalizeSettings(saved), saved);
});

test("normalizeCheck / normalizeTicket repair shapes and drop non-objects", () => {
  assert.equal(normalizeCheck(null), null);
  assert.equal(normalizeCheck("junk"), null);
  assert.equal(normalizeTicket(42), null);
  const check = normalizeCheck({ table: 4, outlet: "moon", lines: "nope" });
  assert.equal(check.table, 4);
  assert.equal(check.outlet, "cafe"); // unknown outlet repaired
  assert.deepEqual(check.lines, []);
  assert.equal(check.tipPct, 18);
  assert.equal(check.split, 1);
  const kept = normalizeCheck({ id: "c1", table: 2, outlet: "bar", lines: [{ name: "Soda" }], tipPct: 20 });
  assert.equal(kept.outlet, "bar");
  assert.equal(kept.lines.length, 1);
  assert.equal(kept.tipPct, 20);
  assert.deepEqual(normalizeTicket({ id: "t1", items: "nope" }).items, []);
});

test("normalizeAudit upgrades legacy string entries", () => {
  assert.deepEqual(normalizeAudit("Logged in as Manager"),
    { at: null, role: "—", msg: "Logged in as Manager" });
  const modern = { at: "2026-01-01T00:00:00.000Z", role: "Manager", msg: "Z-out" };
  assert.strictEqual(normalizeAudit(modern), modern);
});

/* ---------- summarize / analytics ---------- */

test("summarize aggregates modern and legacy sales together", () => {
  const atNoon = new Date(2026, 0, 15, 12, 30).toISOString();
  const modern = {
    id: "m1", at: atNoon, total: 38.06, subtotal: 33.47, discount: 3.35,
    tax: 2.52, tip: 5.42, voidTotal: 0, comped: false,
    payment: { method: "Card" },
    lines: [
      { name: "Cheeseburger", category: "Entrees", qty: 2, unitPrice: 14.99 },
      { name: "Iced Tea", category: "Drinks", qty: 1, unitPrice: 3.49 },
    ],
  };
  const legacy = normalizeSale({ total: 20, items: ["Cheeseburger", "Soda"], at: atNoon });
  const sum = summarize([modern, legacy]);
  assert.equal(sum.checks, 2);
  assert.equal(sum.revenue, 58.06);
  assert.equal(sum.subtotal, 33.47); // legacy contributes revenue only
  assert.equal(sum.discount, 3.35);
  assert.equal(sum.tax, 2.52);
  assert.equal(sum.tips, 5.42);
  assert.equal(sum.legacy, 1);
  assert.equal(sum.itemsSold, 5);
  assert.equal(sum.avgCheck, 29.03);
  assert.equal(sum.itemsPerCheck, 2.5);
  // Category revenue excludes legacy lines (no unit price known).
  assert.deepEqual(sum.byCategory, { Entrees: 29.98, Drinks: 3.49 });
  assert.equal(sum.topItems.Cheeseburger, 3);
  assert.equal(sum.topItems.Soda, 1);
  assert.deepEqual(sum.payments.Card, { count: 1, amount: 38.06 });
  assert.deepEqual(sum.payments.Unknown, { count: 1, amount: 20 });
  assert.equal(sum.byHour[12], 58.06);
});

/* ---------- reportingMetrics: only stored-field metrics ---------- */

const metricSales = () => [
  { // discounted, voided, split, modifiers, steakhouse, server Alex
    id: "a", at: "2026-12-27T18:00:00", total: 110, subtotal: 100, discount: 10,
    tax: 7.54, tip: 18, voidTotal: 25, comped: false, guests: 4, split: 2,
    outlet: "steakhouse", server: "Alex", payment: { method: "Card" },
    lines: [
      { name: "Ribeye", category: "Entrees", station: "Grill", qty: 2, unitPrice: 40, mods: ["Medium rare"] },
      { name: "Wine", category: "Drinks", station: "Bar", qty: 2, unitPrice: 10, mods: [] },
    ],
  },
  { // comped: discount == subtotal, no tip base
    id: "b", at: "2026-12-27T19:00:00", total: 0, subtotal: 50, discount: 50,
    tax: 0, tip: 0, voidTotal: 0, comped: true, guests: 2, split: 1,
    outlet: "cafe", server: "", payment: { method: "Cash" },
    lines: [{ name: "Burger", category: "Entrees", station: "Grill", qty: 1, unitPrice: 50, mods: ["Add cheese +1.50"] }],
  },
  { // plain check, guests not recorded
    id: "c", at: "2026-12-27T20:00:00", total: 55, subtotal: 50, discount: 0,
    tax: 4.19, tip: 9, voidTotal: 0, comped: false, split: 1,
    outlet: "cafe", server: "Alex", payment: { method: "Card" },
    lines: [{ name: "Fries", category: "Sides", station: "Fryer", qty: 5, unitPrice: 10, mods: [] }],
  },
];

test("reportingMetrics computes void/comp/discount/tip rates from stored fields", () => {
  const m = reportingMetrics(metricSales());
  assert.equal(m.checks, 3);
  assert.equal(m.legacyExcluded, 0);
  assert.equal(m.grossSubtotal, 200);
  assert.equal(m.voidAmount, 25);
  assert.equal(m.voidRate, 0.1111); // 25 / (200 + 25)
  assert.equal(m.voidCheckRate, 0.3333);
  assert.equal(m.compChecks, 1);
  assert.equal(m.compRate, 0.3333);
  assert.equal(m.compAmount, 50);
  assert.equal(m.compAmountRate, 0.25); // 50 / 200 gross
  // Discount rate excludes the comp: 10 / (100 + 50) non-comp gross.
  assert.equal(m.discountAmount, 10);
  assert.equal(m.discountChecks, 1);
  assert.equal(m.discountRate, 0.0667);
  // Tip rate on discounted subtotal: 27 / (90 + 0 + 50).
  assert.equal(m.tips, 27);
  assert.equal(m.tipRate, 0.1929);
  assert.equal(m.splitChecks, 1);
  assert.equal(m.splitRate, 0.3333);
});

test("reportingMetrics guests, modifier attach and mix exclude missing data honestly", () => {
  const m = reportingMetrics(metricSales());
  // Guests recorded on 2 of 3 checks: avg party 6/2, revenue/guest 110/6.
  assert.equal(m.guestChecks, 2);
  assert.equal(m.avgPartySize, 3);
  assert.equal(m.revenuePerGuest, 18.33);
  // 10 items sold, 3 with modifiers (2 ribeye + 1 burger).
  assert.equal(m.itemsSold, 10);
  assert.equal(m.itemsWithMods, 3);
  assert.equal(m.modifierAttachRate, 0.3);
  assert.equal(m.topModifiers["Medium rare"], 2);
  assert.deepEqual(m.byOutlet.steakhouse, { checks: 1, revenue: 110 });
  assert.deepEqual(m.byOutlet.cafe, { checks: 2, revenue: 55 });
  assert.deepEqual(m.byStation.Grill, { items: 3, revenue: 130 });
  assert.deepEqual(m.byStation.Bar, { items: 2, revenue: 20 });
  assert.deepEqual(m.byStation.Fryer, { items: 5, revenue: 50 });
  assert.deepEqual(m.byServer.Alex, { checks: 2, revenue: 165, tips: 27 });
  assert.deepEqual(m.byServer.Unspecified, { checks: 1, revenue: 0, tips: 0 });
});

test("reportingMetrics excludes legacy records and counts them", () => {
  const legacy = normalizeSale({ total: 999, items: ["Cheeseburger"], at: "2026-12-27T12:00:00" });
  const m = reportingMetrics([...metricSales(), legacy]);
  assert.equal(m.checks, 3); // legacy revenue/fields never enter the rates
  assert.equal(m.legacyExcluded, 1);
  assert.equal(m.grossSubtotal, 200);
  assert.equal(m.revenue, 165);
});

test("reportingMetrics of no (or only legacy) sales is zeroes, never NaN", () => {
  for (const sales of [[], [normalizeSale({ total: 20, items: ["Soda"] })]]) {
    const m = reportingMetrics(sales);
    assert.equal(m.checks, 0);
    for (const key of ["voidRate", "compRate", "discountRate", "tipRate",
      "avgPartySize", "revenuePerGuest", "modifierAttachRate", "splitRate"]) {
      assert.equal(m[key], 0, key);
    }
    assert.deepEqual(m.byOutlet, {});
    assert.deepEqual(m.byStation, {});
  }
});

test("summarize of no sales is all zeroes", () => {
  const sum = summarize([]);
  assert.equal(sum.checks, 0);
  assert.equal(sum.revenue, 0);
  assert.equal(sum.avgCheck, 0);
  assert.equal(sum.itemsPerCheck, 0);
  assert.deepEqual(sum.byCategory, {});
});

test("buildDemoSales is deterministic, labeled demo, and internally consistent", () => {
  const items = SAMPLE.map((item, idx) => normalizeItem(item, idx));
  const now = new Date(2026, 11, 27, 13, 0);
  const a = buildDemoSales(items, DEFAULT_SETTINGS, now);
  const b = buildDemoSales(items, DEFAULT_SETTINGS, now);
  assert.deepEqual(a, b);
  assert.ok(a.length > 50, `expected a week of sample checks, got ${a.length}`);
  assert.ok(a.every((s) => s.demo === true));
  for (const sale of a) {
    const t = computeTotals(sale.lines,
      { discountPct: sale.discountPct, tipPct: sale.tipPct, taxRate: DEFAULT_SETTINGS.taxRate });
    assert.equal(sale.total, t.total);
  }
  const sum = summarize(a);
  assert.equal(sum.checks, a.length);
  assert.ok(sum.revenue > 0);
});

/* ---------- Storage write success / failure ---------- */

test("store.write reports failure without localStorage (Node) instead of throwing", () => {
  assert.equal(store.write("pos-test", { a: 1 }), false);
  assert.deepEqual(store.read("pos-test", ["fallback"]), ["fallback"]);
});

test("store.write returns true on success and false when setItem throws", () => {
  const backing = new Map();
  global.localStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, v),
  };
  try {
    assert.equal(store.write("pos-test", [1, 2]), true);
    assert.deepEqual(store.read("pos-test", []), [1, 2]);
    global.localStorage.setItem = () => { throw new Error("QuotaExceededError"); };
    assert.equal(store.write("pos-test", [3]), false);
  } finally {
    delete global.localStorage;
  }
});

test("a failed write unhides the storage warning; it reappears after dismissal", () => {
  const banner = { hidden: true };
  global.document = { getElementById: (id) => (id === "storage-warning" ? banner : null) };
  global.localStorage = {
    getItem: () => null,
    setItem: () => { throw new Error("QuotaExceededError"); },
  };
  try {
    assert.equal(store.write("pos-test", 1), false);
    assert.equal(banner.hidden, false); // warning surfaced
    banner.hidden = true; // user dismisses it
    assert.equal(store.write("pos-test", 2), false);
    assert.equal(banner.hidden, false); // next failure brings it back
  } finally {
    delete global.document;
    delete global.localStorage;
  }
});

/* ---------- Corrupted persisted state must not blank the app ---------- */

test("app loads with corrupted/non-array values in every storage key", () => {
  const corrupted = {
    "pos-menu-items-v4": "junk",
    "pos-sales": { not: "an array" },
    "pos-audit": 42,
    "pos-open-checks-v1": "nope",
    "pos-kitchen-v1": null,
    "pos-settings-v1": "junk",
    "pos-zreports-v1": { nope: true },
    "pos-demo-seeded-v1": "junk",
  };
  global.localStorage = {
    getItem: (k) => (k in corrupted ? JSON.stringify(corrupted[k]) : null),
    setItem: () => {},
  };
  try {
    delete require.cache[require.resolve("../app.js")];
    assert.doesNotThrow(() => require("../app.js"));
  } finally {
    delete global.localStorage;
    delete require.cache[require.resolve("../app.js")];
  }
});

test("app loads when persisted arrays contain non-object entries", () => {
  const corrupted = {
    "pos-menu-items-v4": [null, "junk", 42],
    "pos-sales": [null, "junk", 42, []],
    "pos-audit": [null, "legacy string entry"],
    "pos-open-checks-v1": [null, { table: 2 }, "junk"],
    "pos-kitchen-v1": [null, { id: "t1", items: "nope" }],
    "pos-settings-v1": { taxRate: "lots" },
    "pos-zreports-v1": [null, { at: "2026-01-01T00:00:00.000Z", checks: 3, revenue: 50 }],
  };
  global.localStorage = {
    getItem: (k) => (k in corrupted ? JSON.stringify(corrupted[k]) : null),
    setItem: () => {},
  };
  try {
    delete require.cache[require.resolve("../app.js")];
    assert.doesNotThrow(() => require("../app.js"));
  } finally {
    delete global.localStorage;
    delete require.cache[require.resolve("../app.js")];
  }
});
