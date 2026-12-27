/* ============================================================
   POS Menu Manager
   Vanilla JS, no build step, no dependencies.

   Architecture
     1. Sample data & constants
     2. Utilities (pure)
     3. Storage + migration of legacy localStorage shapes
     4. State
     5. Pricing & analytics (pure, unit-testable in Node)
     6. CSV parse/serialize (pure)
     7. Backup / restore envelope (pure)
     8. Rendering (one renderer per view, no wrapper chains)
     9. Toasts, storage warning & modal
    10. Order actions
    11. Menu, kitchen, admin & data actions
    12. Actions (single delegated click handler, no inline onclick)
    13. Event wiring & init

   Persisted keys
     pos-menu-items-v4  legacy — menu items (extended in place)
     pos-sales          legacy — closed checks (extended in place)
     pos-audit          legacy — audit entries (strings -> objects)
     pos-open-checks-v1 open guest checks / tabs
     pos-kitchen-v1     kitchen tickets
     pos-settings-v1    tax / happy hour / thresholds / last Z-out
     pos-zreports-v1    end-of-day Z-report history
     pos-demo-seeded-v1 flag: demo sales seeded / dismissed (never re-seed)
   ============================================================ */
"use strict";

/* ---------- 1. Sample data & constants ---------- */
// 55 casino-café style SAMPLE items. These are illustrative demo data,
// not Boyd Gaming's (or any property's) actual menu or prices.
const SAMPLE = [
  { id: 1, name: "Cheeseburger", category: "Entrees", price: 14.99, sku: "ENT-001", available: true },
  { id: 2, name: "Chicken Wings", category: "Appetizers", price: 12.49, sku: "APP-001", available: true },
  { id: 3, name: "French Fries", category: "Sides", price: 5.99, sku: "SID-001", available: true },
  { id: 4, name: "Iced Tea", category: "Drinks", price: 3.49, sku: "DRK-001", available: true },
  { id: 5, name: "Cheesecake", category: "Desserts", price: 7.99, sku: "DES-001", available: false },
  { id: 6, name: "Prime Rib", category: "Entrees", price: 32.99, sku: "ENT-002", available: true },
  { id: 7, name: "Ribeye Steak", category: "Entrees", price: 36.99, sku: "ENT-003", available: true },
  { id: 8, name: "New York Strip", category: "Entrees", price: 34.99, sku: "ENT-004", available: true },
  { id: 9, name: "Filet Mignon", category: "Entrees", price: 42.99, sku: "ENT-005", available: true },
  { id: 10, name: "Grilled Salmon", category: "Entrees", price: 27.99, sku: "ENT-006", available: true },
  { id: 11, name: "Fish and Chips", category: "Entrees", price: 19.99, sku: "ENT-007", available: true },
  { id: 12, name: "Shrimp Scampi", category: "Entrees", price: 24.99, sku: "ENT-008", available: false },
  { id: 13, name: "Chicken Alfredo", category: "Entrees", price: 21.99, sku: "ENT-009", available: true },
  { id: 14, name: "Spaghetti and Meatballs", category: "Entrees", price: 18.99, sku: "ENT-010", available: true },
  { id: 15, name: "BBQ Ribs", category: "Entrees", price: 26.99, sku: "ENT-011", available: true },
  { id: 16, name: "Club Sandwich", category: "Entrees", price: 15.99, sku: "ENT-012", available: true },
  { id: 17, name: "BLT Sandwich", category: "Entrees", price: 13.99, sku: "ENT-013", available: true },
  { id: 18, name: "Turkey Burger", category: "Entrees", price: 14.49, sku: "ENT-014", available: true },
  { id: 19, name: "Chicken Sandwich", category: "Entrees", price: 14.99, sku: "ENT-015", available: true },
  { id: 20, name: "Patty Melt", category: "Entrees", price: 15.49, sku: "ENT-016", available: true },
  { id: 21, name: "French Dip", category: "Entrees", price: 17.99, sku: "ENT-017", available: true },
  { id: 22, name: "Reuben Sandwich", category: "Entrees", price: 16.99, sku: "ENT-018", available: true },
  { id: 23, name: "Cobb Salad", category: "Entrees", price: 14.99, sku: "ENT-019", available: true },
  { id: 24, name: "Caesar Salad", category: "Entrees", price: 12.99, sku: "ENT-020", available: true },
  { id: 25, name: "Steak and Eggs", category: "Breakfast", price: 19.99, sku: "BRK-002", available: false },
  { id: 26, name: "Pancakes", category: "Breakfast", price: 11.99, sku: "BRK-003", available: true },
  { id: 27, name: "French Toast", category: "Breakfast", price: 12.49, sku: "BRK-004", available: true },
  { id: 28, name: "Biscuits and Gravy", category: "Breakfast", price: 10.99, sku: "BRK-005", available: true },
  { id: 29, name: "Denver Omelette", category: "Breakfast", price: 13.99, sku: "BRK-006", available: true },
  { id: 30, name: "Breakfast Burrito", category: "Breakfast", price: 12.99, sku: "BRK-007", available: true },
  { id: 31, name: "Shrimp Cocktail", category: "Appetizers", price: 16.99, sku: "APP-002", available: true },
  { id: 32, name: "Mozzarella Sticks", category: "Appetizers", price: 10.99, sku: "APP-003", available: true },
  { id: 33, name: "Loaded Nachos", category: "Appetizers", price: 13.99, sku: "APP-004", available: true },
  { id: 34, name: "Spinach Artichoke Dip", category: "Appetizers", price: 11.99, sku: "APP-005", available: true },
  { id: 35, name: "Calamari", category: "Appetizers", price: 14.99, sku: "APP-006", available: true },
  { id: 36, name: "Onion Rings", category: "Sides", price: 7.99, sku: "SID-002", available: true },
  { id: 37, name: "Mashed Potatoes", category: "Sides", price: 5.49, sku: "SID-003", available: true },
  { id: 38, name: "Mac and Cheese", category: "Sides", price: 7.49, sku: "SID-004", available: false },
  { id: 39, name: "Coleslaw", category: "Sides", price: 4.49, sku: "SID-005", available: true },
  { id: 40, name: "Garlic Bread", category: "Sides", price: 5.99, sku: "SID-006", available: true },
  { id: 41, name: "Clam Chowder", category: "Appetizers", price: 8.99, sku: "APP-007", available: true },
  { id: 42, name: "Chicken Noodle Soup", category: "Appetizers", price: 7.99, sku: "APP-008", available: true },
  { id: 43, name: "Chili", category: "Appetizers", price: 8.49, sku: "APP-009", available: true },
  { id: 44, name: "Coffee", category: "Drinks", price: 3.99, sku: "DRK-002", available: true },
  { id: 45, name: "Orange Juice", category: "Drinks", price: 4.49, sku: "DRK-003", available: true },
  { id: 46, name: "Soda", category: "Drinks", price: 3.49, sku: "DRK-004", available: true },
  { id: 47, name: "Lemonade", category: "Drinks", price: 3.99, sku: "DRK-005", available: true },
  { id: 48, name: "Milkshake", category: "Desserts", price: 7.49, sku: "DES-002", available: true },
  { id: 49, name: "Apple Pie", category: "Desserts", price: 7.99, sku: "DES-003", available: true },
  { id: 50, name: "Chocolate Cake", category: "Desserts", price: 8.49, sku: "DES-004", available: true },
  { id: 51, name: "Ice Cream Sundae", category: "Desserts", price: 6.99, sku: "DES-005", available: false },
  { id: 52, name: "Tiramisu", category: "Desserts", price: 8.99, sku: "DES-006", available: true },
  { id: 53, name: "Draft Beer", category: "Drinks", price: 6.99, sku: "DRK-006", available: true },
  { id: 54, name: "House Wine", category: "Drinks", price: 9.99, sku: "DRK-007", available: true },
  { id: 55, name: "Bloody Mary", category: "Drinks", price: 11.99, sku: "DRK-008", available: true },
];

const CATEGORIES = ["Appetizers", "Entrees", "Sides", "Drinks", "Desserts", "Breakfast"];
const STATIONS = ["Grill", "Fryer", "Bar", "Pantry"];
const CATEGORY_STATION = { Entrees: "Grill", Breakfast: "Grill", Appetizers: "Fryer", Sides: "Fryer", Drinks: "Bar", Desserts: "Pantry" };
const CATEGORY_ICON = { Entrees: "i-flame", Breakfast: "i-egg", Appetizers: "i-bowl", Sides: "i-fries", Drinks: "i-cup", Desserts: "i-cake" };
const DEFAULT_MODIFIERS = {
  Entrees: "Add cheese +1.50, No onions, Extra sauce +0.75",
  Breakfast: "Eggs scrambled, Eggs over easy, Extra bacon +3.00",
  Appetizers: "Extra ranch +0.50, Spicy",
  Sides: "Extra crispy, No salt",
  Drinks: "No ice, Extra ice, Refill",
  Desserts: "Add ice cream +2.50, Warm it up",
};
const SAMPLE_FAVORITES = ["Cheeseburger", "Ribeye Steak", "French Fries", "Chicken Wings", "Coffee", "Prime Rib"];
const OUTLETS = {
  cafe: { label: "Café", multiplier: 1 },
  steakhouse: { label: "Steakhouse", multiplier: 1.15 },
  bar: { label: "Bar", multiplier: 0.9 },
};
const COMBOS = [
  { name: "Burger Combo", parts: ["Cheeseburger", "French Fries", "Soda"], price: 19.99 },
  { name: "Steak Dinner Combo", parts: ["Ribeye Steak", "Mashed Potatoes", "House Wine"], price: 44.99 },
  { name: "Breakfast Combo", parts: ["Pancakes", "Coffee", "Orange Juice"], price: 15.99 },
];
const PINS = { "1234": "Server", "9999": "Manager" }; // demo PINs, documented in README
const KEYS = {
  items: "pos-menu-items-v4",
  sales: "pos-sales",
  audit: "pos-audit",
  checks: "pos-open-checks-v1",
  kitchen: "pos-kitchen-v1",
  settings: "pos-settings-v1",
  zreports: "pos-zreports-v1",
  demoSeeded: "pos-demo-seeded-v1",
};
const DEFAULT_SETTINGS = {
  taxRate: 8.375,        // percent
  happyStart: 16,        // 4 PM
  happyEnd: 18,          // 6 PM
  happyDiscount: 25,     // percent off Drinks + Appetizers
  lowStock: 8,
  lastZAt: null,
};
const VIEW_META = {
  dashboard: ["Dashboard", "Today at a glance"],
  order: ["Order", "Build a guest check, send to kitchen, take payment"],
  menu: ["Menu", "Program items, prices, modifiers and availability"],
  kitchen: ["Kitchen", "Live ticket queue by station"],
  reports: ["Reports", "Sales analytics and end-of-day Z-report"],
  admin: ["Admin", "Settings, inventory, data and audit log"],
};

/* ---------- 2. Utilities (pure) ---------- */
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number(n) || 0));
const money = (n) => `$${round2(n).toFixed(2)}`;
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
const hourLabel = (h) => {
  const suffix = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${suffix}`;
};
const isSameDay = (iso, ref = new Date()) => {
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate();
};
const timeAgo = (iso) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
};

/* Roving-tabindex navigation for the Menu / Inventory action tables.
   These stay native <table>s (tabular data with row actions, not an
   editable grid), so table semantics are kept and exactly one action
   button per table is in the Tab order; the rest are tabindex="-1"
   and reached with arrow keys, like the Order item grid.
   Pure: `enabled` is a rows x cols boolean matrix, one entry per row
   action button (false = disabled, e.g. Add on an 86'd item).
   tableNavTarget returns [row, col], or null when a directional key
   has nowhere to go. Left/Right walk action-to-action, wrapping to
   the next/previous row and skipping disabled actions; Up/Down keep
   the action column, landing on the nearest enabled action when that
   column is disabled in the target row (ties prefer the right-hand
   action); Home/End go to the row's first/last enabled action
   (Ctrl+Home/End: the table's); PageUp/PageDown jump pageSize rows.
   Home/End/Page keys clamp to the table, so they may return the
   current cell; arrow keys return null at the table edge. */
const TABLE_NAV_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown",
  "Home", "End", "PageUp", "PageDown"];
function nearestEnabledCol(cells, col) {
  if (!Array.isArray(cells)) return null;
  let best = null;
  cells.forEach((on, c) => {
    if (!on) return;
    if (best === null || Math.abs(c - col) < Math.abs(best - col)
      || (Math.abs(c - col) === Math.abs(best - col) && c > best)) best = c;
  });
  return best;
}
function edgeEnabledCell(enabled, fromEnd) {
  const rows = fromEnd ? [...enabled.keys()].reverse() : [...enabled.keys()];
  for (const r of rows) {
    const cells = Array.isArray(enabled[r]) ? enabled[r] : [];
    const cols = fromEnd ? [...cells.keys()].reverse() : [...cells.keys()];
    for (const c of cols) if (cells[c]) return [r, c];
  }
  return null;
}
function tableNavTarget(enabled, row, col, key, { pageSize = 10, ctrlKey = false } = {}) {
  if (!Array.isArray(enabled) || !enabled.length || !TABLE_NAV_KEYS.includes(key)) return null;
  if (!Number.isInteger(row) || !Number.isInteger(col)
    || row < 0 || row >= enabled.length || col < 0) return null;
  const rowCells = (r) => (Array.isArray(enabled[r]) ? enabled[r] : []);
  if (key === "ArrowRight" || key === "ArrowLeft") {
    const dir = key === "ArrowRight" ? 1 : -1;
    for (let r = row; r >= 0 && r < enabled.length; r += dir) {
      const cells = rowCells(r);
      const start = r === row ? col + dir : (dir > 0 ? 0 : cells.length - 1);
      for (let c = start; c >= 0 && c < cells.length; c += dir) {
        if (cells[c]) return [r, c];
      }
    }
    return null;
  }
  if (key === "ArrowDown" || key === "ArrowUp") {
    const r = row + (key === "ArrowDown" ? 1 : -1);
    if (r < 0 || r >= enabled.length) return null;
    const c = nearestEnabledCol(rowCells(r), col);
    return c === null ? null : [r, c];
  }
  if (key === "Home" || key === "End") {
    if (ctrlKey) return edgeEnabledCell(enabled, key === "End");
    const cells = rowCells(row);
    const c = key === "Home" ? cells.indexOf(true) : cells.lastIndexOf(true);
    return c === -1 ? null : [row, c];
  }
  // PageUp / PageDown: jump pageSize rows, clamped to the table.
  const jump = Math.max(1, Math.trunc(pageSize) || 10);
  const r = Math.min(enabled.length - 1,
    Math.max(0, row + (key === "PageDown" ? jump : -jump)));
  const c = nearestEnabledCol(rowCells(r), col);
  return c === null ? null : [r, c];
}
/* Which action button holds a table's single Tab stop after a render:
   the remembered stop if its row is still shown (falling back to that
   row's first enabled action when the remembered one became disabled,
   e.g. Add after an 86), otherwise the first enabled action in the
   table. Null when the table has no enabled action (empty filter). */
function resolveRovingStop(items, actions, isEnabled, preferred) {
  if (!Array.isArray(items) || !Array.isArray(actions)) return null;
  const firstEnabled = (item) => actions.find((a) => isEnabled(item, a)) || null;
  if (preferred) {
    const item = items.find((i) => String(i.id) === String(preferred.id));
    if (item) {
      const action = actions.includes(preferred.action) && isEnabled(item, preferred.action)
        ? preferred.action : firstEnabled(item);
      if (action) return { id: String(item.id), action };
    }
  }
  for (const item of items) {
    const action = firstEnabled(item);
    if (action) return { id: String(item.id), action };
  }
  return null;
}

/* ---------- 3. Storage + migration ---------- */
// Safe adapter: no-ops outside the browser so pure logic can be
// required and tested in Node. write() reports success/failure so a
// full/blocked localStorage never silently loses data: on failure in
// the browser it surfaces the persistent storage warning banner
// (showStorageWarning, section 9) prompting a CSV export.
const store = {
  read(key, fallback) {
    try {
      if (typeof localStorage === "undefined") return fallback;
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  write(key, value) {
    try {
      if (typeof localStorage === "undefined") return false;
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      // Storage full / private mode / blocked: app keeps working in
      // memory, but the user is told their changes are not saved.
      if (typeof document !== "undefined") showStorageWarning();
      return false;
    }
  },
};

// Shape guards for persisted data: a corrupted or hand-edited value
// (wrong type, non-array, non-object entries) must fall back to
// defaults instead of blanking the app.
const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const asArray = (value) => (Array.isArray(value) ? value : []);
// Settings: keep only known keys with sane types, defaults otherwise.
function normalizeSettings(saved) {
  const src = isRecord(saved) ? saved : {};
  const num = (value, fallback) =>
    Number.isFinite(Number(value)) && value !== null && value !== undefined && value !== ""
      ? Number(value) : fallback;
  return {
    taxRate: clamp(num(src.taxRate, DEFAULT_SETTINGS.taxRate), 0, 25),
    happyStart: clamp(Math.trunc(num(src.happyStart, DEFAULT_SETTINGS.happyStart)), 0, 23),
    happyEnd: clamp(Math.trunc(num(src.happyEnd, DEFAULT_SETTINGS.happyEnd)), 0, 23),
    happyDiscount: clamp(num(src.happyDiscount, DEFAULT_SETTINGS.happyDiscount), 0, 90),
    lowStock: clamp(Math.trunc(num(src.lowStock, DEFAULT_SETTINGS.lowStock)), 0, 100),
    lastZAt: typeof src.lastZAt === "string" ? src.lastZAt : null,
  };
}

// Fill in fields older saves may lack; never overwrite user values.
// Non-object entries (null, string, number, array) become a safe
// default item instead of throwing during load.
function normalizeItem(rawItem, idx = 0) {
  const item = isRecord(rawItem) ? rawItem : {};
  const category = CATEGORIES.includes(item.category) ? item.category : (item.category || "Entrees");
  return {
    id: item.id ?? uid(),
    name: String(item.name || "Unnamed item"),
    category,
    price: round2(Math.max(0, Number(item.price) || 0)),
    sku: String(item.sku || "").toUpperCase(),
    available: item.available !== false,
    modifiers: typeof item.modifiers === "string" ? item.modifiers : (DEFAULT_MODIFIERS[category] || ""),
    station: STATIONS.includes(item.station) ? item.station : (CATEGORY_STATION[category] || "Grill"),
    stock: Number.isFinite(Number(item.stock)) && item.stock !== null && item.stock !== undefined
      ? Math.max(0, Math.trunc(Number(item.stock)))
      : 5 + ((idx * 7) % 40), // same deterministic seed the old version used
    favorite: item.favorite === true,
  };
}
function sampleItems() {
  return SAMPLE.map((item, idx) => normalizeItem(
    { ...item, favorite: SAMPLE_FAVORITES.includes(item.name) }, idx));
}
function loadItems() {
  const saved = store.read(KEYS.items, null);
  if (Array.isArray(saved) && saved.length) return saved.map(normalizeItem);
  return sampleItems();
}
// Legacy sales were { total, items: [names], at }. Normalize to the
// richer shape without inventing money detail we don't have: legacy
// lines carry qty but no price/category, and tax/tip stay null so
// reports can flag them as pre-upgrade records.
function normalizeSale(rawSale) {
  const sale = isRecord(rawSale) ? rawSale : {};
  if (Array.isArray(sale.lines)) return sale;
  const names = Array.isArray(sale.items) ? sale.items : [];
  return {
    id: sale.id || uid(),
    at: sale.at || new Date().toISOString(),
    total: round2(sale.total || 0),
    subtotal: null, discount: null, tax: null, tip: null,
    table: sale.table ?? null, server: sale.server || "", outlet: sale.outlet || "cafe",
    payment: sale.payment || null, legacy: true,
    lines: names.map((name) => ({ name: String(name), category: "Uncategorized", qty: 1, unitPrice: null })),
  };
}
// Legacy audit entries were pre-formatted strings.
function normalizeAudit(entry) {
  if (entry && typeof entry === "object") return entry;
  return { at: null, role: "—", msg: String(entry) };
}
// Open checks / kitchen tickets: keep every saved field, but repair
// the shapes renderers rely on (lines/items arrays, known outlet).
// Non-object entries are dropped by the caller via the null return.
function normalizeCheck(rawCheck) {
  if (!isRecord(rawCheck)) return null;
  return {
    ...rawCheck,
    id: rawCheck.id ?? uid(),
    table: rawCheck.table ?? 1,
    server: rawCheck.server || "",
    guests: rawCheck.guests ?? 2,
    outlet: OUTLETS[rawCheck.outlet] ? rawCheck.outlet : "cafe",
    lines: asArray(rawCheck.lines),
    tipPct: rawCheck.tipPct ?? 18,
    discountPct: rawCheck.discountPct ?? 0,
    split: rawCheck.split ?? 1,
    voidTotal: rawCheck.voidTotal ?? 0,
    comped: rawCheck.comped === true,
    createdAt: rawCheck.createdAt || new Date().toISOString(),
  };
}
function normalizeTicket(rawTicket) {
  if (!isRecord(rawTicket)) return null;
  return { ...rawTicket, items: asArray(rawTicket.items) };
}

/* ---------- 4. State ---------- */
const state = {
  items: loadItems(),
  // Every persisted collection is Array.isArray-guarded: corrupted or
  // non-array storage falls back to empty/defaults, never a crash.
  sales: asArray(store.read(KEYS.sales, [])).map(normalizeSale),
  audit: asArray(store.read(KEYS.audit, [])).map(normalizeAudit),
  checks: asArray(store.read(KEYS.checks, [])).map(normalizeCheck).filter(Boolean),
  kitchen: asArray(store.read(KEYS.kitchen, [])).map(normalizeTicket).filter(Boolean),
  settings: normalizeSettings(store.read(KEYS.settings, {})),
  zreports: asArray(store.read(KEYS.zreports, [])).filter(isRecord),
  role: "Guest",
  happyOverride: null, // null = follow the clock
  view: "dashboard",
  activeCheckId: null,
  orderCat: "All",
  orderQuery: "",
  menuQuery: "",
  menuCat: "",
  kitchenStation: "All",
  reportScope: "today",
};

function newCheck(table) {
  const used = new Set(state.checks.map((c) => c.table));
  let t = table;
  if (!t) { t = 1; while (used.has(t)) t += 1; }
  return {
    id: uid(), table: t, server: "", guests: 2, outlet: "cafe",
    lines: [], tipPct: 18, discountPct: 0, split: 1,
    voidTotal: 0, comped: false, createdAt: new Date().toISOString(),
  };
}
if (!state.checks.length) state.checks = [newCheck(1)];
state.activeCheckId = state.checks[0].id;
const activeCheck = () => state.checks.find((c) => c.id === state.activeCheckId) || state.checks[0];

const persist = {
  items: () => store.write(KEYS.items, state.items),
  sales: () => store.write(KEYS.sales, state.sales),
  audit: () => store.write(KEYS.audit, state.audit),
  checks: () => store.write(KEYS.checks, state.checks),
  kitchen: () => store.write(KEYS.kitchen, state.kitchen),
  settings: () => store.write(KEYS.settings, state.settings),
  zreports: () => store.write(KEYS.zreports, state.zreports),
};
function audit(msg) {
  state.audit.unshift({ at: new Date().toISOString(), role: state.role, msg });
  state.audit = state.audit.slice(0, 100);
  persist.audit();
}
const canServe = () => state.role === "Server" || state.role === "Manager";
const isManager = () => state.role === "Manager";

/* ---------- 5. Pricing & analytics (pure) ---------- */
function isHappyHour(date = new Date(), settings = DEFAULT_SETTINGS, override = null) {
  if (override !== null) return override;
  const h = date.getHours();
  const { happyStart, happyEnd } = settings;
  return happyStart <= happyEnd ? (h >= happyStart && h < happyEnd) : (h >= happyStart || h < happyEnd);
}
const happyNow = () => isHappyHour(new Date(), state.settings, state.happyOverride);

// Menu price after outlet multiplier and happy-hour discount.
function priceFor(item, outletKey = "cafe", happy = false, settings = DEFAULT_SETTINGS) {
  let p = Number(item.price) * (OUTLETS[outletKey]?.multiplier ?? 1);
  if (happy && (item.category === "Drinks" || item.category === "Appetizers")) {
    p *= 1 - clamp(settings.happyDiscount, 0, 90) / 100;
  }
  return round2(p);
}
function parseModifiers(text) {
  return String(text || "").split(",").map((s) => s.trim()).filter(Boolean).map((label) => {
    const match = label.match(/\+\$?\s*([0-9]+(?:\.[0-9]+)?)\s*$/);
    return { label, extra: match ? round2(match[1]) : 0 };
  });
}
// lines: [{ unitPrice, qty }] — discount/tip/tax all on the
// discounted subtotal, matching the original app's math.
function computeTotals(lines, { discountPct = 0, tipPct = 0, taxRate = DEFAULT_SETTINGS.taxRate } = {}) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0));
  const discount = round2(subtotal * clamp(discountPct, 0, 100) / 100);
  const taxable = round2(subtotal - discount);
  const tax = round2(taxable * clamp(taxRate, 0, 25) / 100);
  const tip = round2(taxable * clamp(tipPct, 0, 100) / 100);
  return { subtotal, discount, tax, tip, total: round2(taxable + tax + tip) };
}
const checkTotals = (check) => computeTotals(check.lines, {
  discountPct: check.discountPct, tipPct: check.tipPct, taxRate: state.settings.taxRate,
});

// Aggregate closed checks. Legacy records contribute revenue, check
// count and item names only (their tax/tip/category are unknown).
function summarize(sales) {
  const out = {
    checks: sales.length, revenue: 0, subtotal: 0, discount: 0, tax: 0, tips: 0,
    itemsSold: 0, legacy: 0, voids: 0, comps: 0,
    byCategory: {}, byHour: {}, topItems: {}, payments: {},
  };
  for (const sale of sales) {
    out.revenue += sale.total || 0;
    if (sale.legacy) out.legacy += 1;
    out.subtotal += sale.subtotal || 0;
    out.discount += sale.discount || 0;
    out.tax += sale.tax || 0;
    out.tips += sale.tip || 0;
    out.voids += sale.voidTotal || 0;
    if (sale.comped) out.comps += 1;
    const hour = new Date(sale.at).getHours();
    out.byHour[hour] = (out.byHour[hour] || 0) + (sale.total || 0);
    const method = sale.payment?.method || "Unknown";
    out.payments[method] = out.payments[method] || { count: 0, amount: 0 };
    out.payments[method].count += 1;
    out.payments[method].amount += sale.total || 0;
    for (const line of sale.lines || []) {
      const qty = line.qty || 1;
      out.itemsSold += qty;
      out.topItems[line.name] = (out.topItems[line.name] || 0) + qty;
      if (line.unitPrice !== null && line.unitPrice !== undefined) {
        const cat = line.category || "Uncategorized";
        out.byCategory[cat] = (out.byCategory[cat] || 0) + line.unitPrice * qty;
      }
    }
  }
  out.revenue = round2(out.revenue);
  out.avgCheck = out.checks ? round2(out.revenue / out.checks) : 0;
  out.itemsPerCheck = out.checks ? Math.round((out.itemsSold / out.checks) * 10) / 10 : 0;
  return out;
}
const topEntries = (obj, limit = 6) =>
  Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, limit);

/* Deeper report metrics, computed ONLY from fields actually stored on
   modern sale records (see pos-reporting-feasibility notes):
   - Legacy records are excluded (their subtotal/discount/tax/tip are
     null and outlet was defaulted, not recorded); the excluded count
     is returned so the UI can label it.
   - Voids are "recorded manager voids": voidTotal only accumulates
     the manager Void-last action, not line removals.
   - Modifier attach rate only: modifier revenue is not separable
     because line unitPrice already includes modifier extras.
   - No station/ticket times: tickets store no per-status timestamps,
     so no prep-time metric is computed or estimated here. */
function reportingMetrics(sales) {
  const modern = sales.filter((s) => !s.legacy && s.subtotal !== null && s.subtotal !== undefined);
  const m = {
    checks: modern.length,
    legacyExcluded: sales.length - modern.length,
    grossSubtotal: 0, revenue: 0,
    voidAmount: 0, voidChecks: 0,
    compChecks: 0, compAmount: 0,
    discountChecks: 0, discountAmount: 0, nonCompGross: 0,
    tips: 0, tipBase: 0,
    guests: 0, guestChecks: 0, guestRevenue: 0,
    splitChecks: 0,
    itemsSold: 0, itemsWithMods: 0, topModifiers: {},
    byOutlet: {}, byServer: {}, byStation: {},
  };
  for (const sale of modern) {
    const subtotal = sale.subtotal || 0;
    const discount = sale.discount || 0;
    m.grossSubtotal += subtotal;
    m.revenue += sale.total || 0;
    if ((sale.voidTotal || 0) > 0) { m.voidAmount += sale.voidTotal; m.voidChecks += 1; }
    if (sale.comped) { m.compChecks += 1; m.compAmount += discount; }
    else {
      m.nonCompGross += subtotal;
      if (discount > 0) { m.discountChecks += 1; m.discountAmount += discount; }
    }
    m.tips += sale.tip || 0;
    m.tipBase += subtotal - discount;
    if (Number(sale.guests) > 0) {
      m.guests += Number(sale.guests); m.guestChecks += 1; m.guestRevenue += sale.total || 0;
    }
    if ((sale.split || 1) > 1) m.splitChecks += 1;
    const outlet = m.byOutlet[sale.outlet || "cafe"] ??= { checks: 0, revenue: 0 };
    outlet.checks += 1; outlet.revenue += sale.total || 0;
    const server = m.byServer[sale.server || "Unspecified"] ??= { checks: 0, revenue: 0, tips: 0 };
    server.checks += 1; server.revenue += sale.total || 0; server.tips += sale.tip || 0;
    for (const line of sale.lines || []) {
      const qty = line.qty || 1;
      m.itemsSold += qty;
      const mods = Array.isArray(line.mods) ? line.mods : [];
      if (mods.length) m.itemsWithMods += qty;
      mods.forEach((label) => { m.topModifiers[label] = (m.topModifiers[label] || 0) + qty; });
      if (line.unitPrice !== null && line.unitPrice !== undefined) {
        const station = m.byStation[line.station || "Uncategorized"] ??= { items: 0, revenue: 0 };
        station.items += qty; station.revenue += line.unitPrice * qty;
      }
    }
  }
  const rate = (num, den) => (den > 0 ? Math.round((num / den) * 10000) / 10000 : 0);
  m.grossSubtotal = round2(m.grossSubtotal);
  m.revenue = round2(m.revenue);
  m.voidAmount = round2(m.voidAmount);
  m.compAmount = round2(m.compAmount);
  m.discountAmount = round2(m.discountAmount);
  m.tips = round2(m.tips);
  m.voidRate = rate(m.voidAmount, m.grossSubtotal + m.voidAmount);
  m.voidCheckRate = rate(m.voidChecks, m.checks);
  m.compRate = rate(m.compChecks, m.checks);
  m.compAmountRate = rate(m.compAmount, m.grossSubtotal);
  m.discountRate = rate(m.discountAmount, m.nonCompGross);
  m.tipRate = rate(m.tips, m.tipBase);
  m.avgPartySize = m.guestChecks ? Math.round((m.guests / m.guestChecks) * 10) / 10 : 0;
  m.revenuePerGuest = m.guests ? round2(m.guestRevenue / m.guests) : 0;
  m.splitRate = rate(m.splitChecks, m.checks);
  m.modifierAttachRate = rate(m.itemsWithMods, m.itemsSold);
  Object.values(m.byOutlet).forEach((o) => { o.revenue = round2(o.revenue); });
  Object.values(m.byServer).forEach((o) => { o.revenue = round2(o.revenue); o.tips = round2(o.tips); });
  Object.values(m.byStation).forEach((o) => { o.revenue = round2(o.revenue); });
  return m;
}


/* ----- Demo sales seeding -----
   First load only: if there are no closed checks at all and the demo
   flag has never been set, seed a clearly-labeled week of sample
   sales (demo: true on every record) so the dashboard and reports
   have something to show. Existing sales are never touched or mixed
   with: an install that already has sales just gets the flag set,
   and clearing demo data (banner button, first real check, Z-out or
   Clear sales history) leaves the flag set so it never re-seeds. */
function buildDemoSales(items, settings = DEFAULT_SETTINGS, now = new Date()) {
  const pool = items.filter((i) => i.available);
  const usable = pool.length >= 5 ? pool : items;
  if (!usable.length) return [];
  // Deterministic RNG so the sample week is stable between reloads.
  let seed = 20261227;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const catWeight = { Entrees: 3, Drinks: 3, Appetizers: 2, Sides: 2, Breakfast: 2, Desserts: 1 };
  const weighted = [];
  usable.forEach((item) => {
    const w = (catWeight[item.category] || 1) * (item.favorite ? 3 : 1);
    for (let i = 0; i < w; i += 1) weighted.push(item);
  });
  const servers = ["Alex", "Jordan", "Sam", "Taylor", "Riley"];
  const serviceHours = [7, 8, 9, 11, 12, 12, 13, 17, 18, 18, 19, 19, 20, 21];
  const sales = [];
  let seq = 0;

  const makeCheck = (at) => {
    seq += 1;
    const outlet = rand() < 0.78 ? "cafe" : rand() < 0.55 ? "steakhouse" : "bar";
    const lineCount = rand() < 0.35 ? 1 : rand() < 0.72 ? 2 : rand() < 0.93 ? 3 : 4;
    const chosen = new Map();
    for (let i = 0; i < lineCount; i += 1) {
      const item = pick(weighted);
      const qty = rand() < 0.82 ? 1 : 2;
      if (chosen.has(item.id)) chosen.get(item.id).qty += qty;
      else chosen.set(item.id, {
        name: item.name, category: item.category, station: item.station,
        qty, unitPrice: priceFor(item, outlet, false, settings), mods: [],
      });
    }
    const lines = [...chosen.values()];
    const discountPct = rand() < 0.08 ? 10 : 0;
    const tipPct = pick([15, 18, 18, 20, 20, 25]);
    const totals = computeTotals(lines, { discountPct, tipPct, taxRate: settings.taxRate });
    return {
      id: `demo-${seq}`, demo: true, at: at.toISOString(),
      table: 1 + Math.floor(rand() * 24), server: pick(servers),
      guests: pick([1, 2, 2, 2, 3, 4]), outlet,
      subtotal: totals.subtotal, discount: totals.discount, discountPct,
      tax: totals.tax, tip: totals.tip, tipPct, total: totals.total,
      split: 1, voidTotal: rand() < 0.05 ? round2(4 + rand() * 12) : 0, comped: false,
      payment: { method: rand() < 0.72 ? "Card" : "Cash", tendered: null, change: null },
      lines,
    };
  };

  // Six full past days at café service hours (weekends busier)…
  for (let daysAgo = 6; daysAgo >= 1; daysAgo -= 1) {
    const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - daysAgo);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const count = 16 + Math.floor(rand() * 9) + (weekend ? 6 : 0);
    for (let i = 0; i < count; i += 1) {
      const at = new Date(day);
      at.setHours(pick(serviceHours), Math.floor(rand() * 60), 0, 0);
      sales.push(makeCheck(at));
    }
  }
  // …plus today so far, spread from opening (or midnight) up to now,
  // so today's KPIs and hourly chart are populated whenever it loads.
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = nowMin > 7 * 60 ? 7 * 60 : 0;
  const todayCount = 14 + Math.floor(rand() * 8);
  for (let i = 0; i < todayCount; i += 1) {
    const at = new Date(now); at.setHours(0, 0, 0, 0);
    const minute = nowMin - startMin > 5
      ? startMin + Math.floor(rand() * (nowMin - startMin))
      : Math.max(1, nowMin - Math.floor(rand() * 4));
    at.setMinutes(minute);
    sales.push(makeCheck(at));
  }
  return sales.sort((a, b) => new Date(a.at) - new Date(b.at));
}

function seedDemoSalesIfNeeded() {
  if (typeof localStorage === "undefined") return; // Node tests: no seeding
  if (store.read(KEYS.demoSeeded, null)) return; // seeded or dismissed before
  if (state.sales.length) {
    // Established install with real history: never seed into it.
    store.write(KEYS.demoSeeded, { dismissedAt: new Date().toISOString(), reason: "existing-sales" });
    return;
  }
  const demo = buildDemoSales(state.items, state.settings);
  if (!demo.length) return;
  state.sales = demo;
  store.write(KEYS.demoSeeded, { seededAt: new Date().toISOString(), checks: demo.length });
  persist.sales();
  state.audit.unshift({
    at: new Date().toISOString(), role: "System",
    msg: `Seeded ${demo.length} demo sample checks (first load, no sales history yet)`,
  });
  state.audit = state.audit.slice(0, 100);
  persist.audit();
}

// Remove only the seeded sample checks; real sales are untouched and
// the flag stays set so demo data never comes back on its own.
function purgeDemoSales(reason) {
  const count = state.sales.filter((s) => s.demo).length;
  if (!count) return 0;
  state.sales = state.sales.filter((s) => !s.demo);
  const seededFlag = store.read(KEYS.demoSeeded, {});
  store.write(KEYS.demoSeeded, {
    ...(isRecord(seededFlag) ? seededFlag : {}),
    clearedAt: new Date().toISOString(), reason,
  });
  persist.sales();
  return count;
}

/* ---------- 6. CSV (pure) ---------- */
// RFC-4180-style parser: quoted fields, embedded commas/quotes/newlines.
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  const src = String(text).replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}
const toCSV = (rows) => rows
  .map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(","))
  .join("\r\n");

/* ---------- 7. Backup / restore (pure) ---------- */
/* A backup is one JSON envelope holding every user-owned collection
   exactly as persisted (the section 3 keys), so the whole install can
   move to another browser or device — there is no server or sync.
   Demo PINs are constants in code and are never stored, so they are
   never in a backup. There are no regenerable caches to exclude:
   every key below is user data. */
const BACKUP_APP = "pos-menu-manager";
const BACKUP_SCHEMA_VERSION = 1;
const BACKUP_KEYS = ["items", "sales", "audit", "checks", "kitchen",
  "settings", "zreports", "demoSeeded"];
const cloneJSON = (value) => JSON.parse(JSON.stringify(value ?? null));

// Envelope from a data object keyed like BACKUP_KEYS. Unknown keys are
// dropped and values deep-cloned, so later edits can't mutate a backup
// that is about to be downloaded (or vice versa).
function buildBackup(data, exportedAt = new Date().toISOString()) {
  const src = isRecord(data) ? data : {};
  const out = {};
  BACKUP_KEYS.forEach((key) => { out[key] = cloneJSON(src[key] ?? null); });
  return { app: BACKUP_APP, schemaVersion: BACKUP_SCHEMA_VERSION, exportedAt, data: out };
}

// Run every collection through the same normalizers used at load, so a
// hand-edited or legacy-shaped backup is repaired exactly like
// corrupted localStorage instead of blanking the app. Sales/tickets
// that lack an id get one (merge dedupe keys on it); records the app
// itself stored always have ids, so they pass through unchanged.
function normalizeBackupData(rawData) {
  const src = isRecord(rawData) ? rawData : {};
  const withId = (record) => (record.id === null || record.id === undefined
    ? { ...record, id: uid() } : record);
  return {
    items: asArray(src.items).map(normalizeItem),
    sales: asArray(src.sales).map((sale) => withId(normalizeSale(sale))),
    audit: asArray(src.audit).map(normalizeAudit).slice(0, 100),
    checks: asArray(src.checks).map(normalizeCheck).filter(Boolean),
    kitchen: asArray(src.kitchen).map(normalizeTicket).filter(Boolean).map(withId),
    settings: normalizeSettings(src.settings),
    zreports: asArray(src.zreports).filter(isRecord),
    demoSeeded: src.demoSeeded ?? null,
  };
}

// Validate an envelope (object or JSON text). On success returns the
// normalized data plus a preview for the confirm dialog; on failure
// returns every problem found and no data, so callers change nothing.
function parseBackup(input) {
  let envelope = input;
  if (typeof input === "string") {
    try { envelope = JSON.parse(input); }
    catch {
      return { ok: false, errors: ["That file is not valid JSON."], preview: null, data: null };
    }
  }
  const errors = [];
  if (!isRecord(envelope)) {
    errors.push("Backup must be a JSON object.");
  } else {
    if (envelope.app !== BACKUP_APP) {
      errors.push(`Not a POS Menu Manager backup (app is ${JSON.stringify(envelope.app ?? null)}).`);
    }
    if (!Number.isInteger(envelope.schemaVersion) || envelope.schemaVersion < 1) {
      errors.push("Backup has no valid schemaVersion.");
    } else if (envelope.schemaVersion > BACKUP_SCHEMA_VERSION) {
      errors.push(`Backup schema version ${envelope.schemaVersion} is newer than this app supports (${BACKUP_SCHEMA_VERSION}). Update the app first.`);
    }
    if (!isRecord(envelope.data)) errors.push("Backup is missing its data object.");
  }
  if (errors.length) return { ok: false, errors, preview: null, data: null };
  const data = normalizeBackupData(cloneJSON(envelope.data));
  const saleTimes = data.sales
    .map((sale) => new Date(sale.at).getTime()).filter(Number.isFinite);
  return {
    ok: true,
    errors: [],
    data,
    preview: {
      exportedAt: typeof envelope.exportedAt === "string" ? envelope.exportedAt : null,
      items: data.items.length,
      sales: data.sales.length,
      checks: data.checks.length,
      kitchen: data.kitchen.length,
      audit: data.audit.length,
      zreports: data.zreports.length,
      salesFrom: saleTimes.length
        ? new Date(saleTimes.reduce((a, b) => Math.min(a, b))).toISOString() : null,
      salesTo: saleTimes.length
        ? new Date(saleTimes.reduce((a, b) => Math.max(a, b))).toISOString() : null,
    },
  };
}

/* Merge = keep everything current, add only what the backup has that
   this device doesn't. Existing records win every conflict: items
   dedupe by SKU (then id), sales / open checks / kitchen tickets by
   id, Z-reports by timestamp + totals, audit entries by content.
   Settings and the demo-seeded flag stay as they are on this device —
   use Replace to take the backup's. Pure: inputs are not mutated. */
function mergeBackupData(current, incoming) {
  const cur = normalizeBackupData(cloneJSON(current));
  const inc = normalizeBackupData(cloneJSON(incoming));

  const items = [...cur.items];
  const seenSkus = new Set(items.map((i) => i.sku).filter(Boolean));
  const seenItemIds = new Set(items.map((i) => String(i.id)));
  inc.items.forEach((item) => {
    if ((item.sku && seenSkus.has(item.sku)) || seenItemIds.has(String(item.id))) return;
    items.push(item);
    if (item.sku) seenSkus.add(item.sku);
    seenItemIds.add(String(item.id));
  });

  const mergeByKey = (curList, incList, keyOf) => {
    const seen = new Set(curList.map(keyOf));
    const merged = [...curList];
    incList.forEach((record) => {
      const key = keyOf(record);
      if (!seen.has(key)) { seen.add(key); merged.push(record); }
    });
    return merged;
  };
  const byId = (record) => String(record.id);

  const audit = mergeByKey(cur.audit, inc.audit,
    (e) => `${e.at ?? ""}|${e.role ?? ""}|${e.msg ?? ""}`)
    .sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? "")))
    .slice(0, 100);

  return {
    items,
    sales: mergeByKey(cur.sales, inc.sales, byId),
    audit,
    checks: mergeByKey(cur.checks, inc.checks, byId),
    kitchen: mergeByKey(cur.kitchen, inc.kitchen, byId),
    settings: cur.settings,
    zreports: mergeByKey(cur.zreports, inc.zreports,
      (z) => `${z.at ?? ""}|${z.checks ?? ""}|${z.revenue ?? ""}`),
    demoSeeded: cur.demoSeeded ?? inc.demoSeeded,
  };
}

/* ---------- 8. Rendering ---------- */
const $ = (id) => document.getElementById(id);
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const emptyState = (title, body, iconName = "i-receipt") =>
  `<div class="empty-state">${icon(iconName)}<p><strong>${escapeHtml(title)}</strong></p><p>${escapeHtml(body)}</p></div>`;

function barChart(entries, format) {
  if (!entries.length) return emptyState("Nothing to chart yet", "Close a check and sales will appear here.", "i-chart");
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return entries.map(([label, value]) => `
    <div class="bar-row">
      <span class="bar-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <span class="bar-track" aria-hidden="true"><span class="bar" style="width:${Math.max(2, Math.round(value / max * 100))}%"></span></span>
      <span class="bar-count">${format(value)}</span>
    </div>`).join("");
}
function rankList(entries, formatMeta) {
  if (!entries.length) return emptyState("No sales yet", "Best sellers will rank here once checks close.", "i-star");
  return `<ol class="rank-list">${entries.map(([name, value], i) => `
    <li><span class="rank-num">${i + 1}</span>
      <span class="rank-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
      <span class="rank-meta">${formatMeta(value)}</span></li>`).join("")}</ol>`;
}
/* Remembered Tab stop per roving table (in memory only, never
   persisted): { id, action } of the last focused row action, so a
   re-render or a return visit lands Tab where the user left off
   instead of resetting to the first row. */
const MENU_ROW_ACTIONS = ["menu-add", "menu-edit", "menu-toggle", "menu-delete"];
const INVENTORY_ROW_ACTIONS = ["stock-dec", "stock-inc", "stock-restock"];
const rovingStops = { menu: null, inventory: null };
function setRovingStop(btn) {
  const key = btn.dataset.roving;
  if (!key || !(key in rovingStops)) return;
  rovingStops[key] = { id: btn.dataset.id, action: btn.dataset.action };
  btn.closest("table")?.querySelectorAll(`[data-roving="${key}"]`)
    .forEach((b) => { b.tabIndex = b === btn ? 0 : -1; });
}

/* Focus preservation across innerHTML re-renders: capture a descriptor
   of the focused control before a renderer replaces DOM, then restore
   focus to the recreated equivalent. Without this, every action that
   re-renders (chips, tabs, steppers, ticket buttons, the 30s kitchen
   refresh) drops keyboard focus to <body>. */
function captureFocus() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const actionEl = el.closest?.("[data-action]");
  if (actionEl) {
    const d = actionEl.dataset;
    const desc = { action: d.action, id: d.id, cat: d.cat, station: d.station, scope: d.scope, index: d.index, view: d.view };
    const rovingEl = el.closest?.("[data-roving]");
    if (rovingEl) {
      desc.roving = rovingEl.dataset.roving;
      const tr = rovingEl.closest("tr");
      desc.row = tr ? [...tr.parentElement.rows].indexOf(tr) : undefined;
    }
    return desc;
  }
  return el.id ? { elementId: el.id } : null;
}
function findFocusTarget(desc) {
  if (!desc) return null;
  if (desc.elementId) return document.getElementById(desc.elementId);
  const candidates = [...document.querySelectorAll(`[data-action="${desc.action}"]`)];
  const matches = (el, keys) => keys.every((k) => desc[k] === undefined || el.dataset[k] === desc[k]);
  const visible = (el) => el && !el.disabled && !el.closest("[hidden]");
  return candidates.find((el) => matches(el, ["id", "cat", "station", "scope", "index", "view"]) && visible(el))
    // Same record, different action (e.g. ticket-advance becomes ticket-recall)
    || (desc.id !== undefined
      ? [...document.querySelectorAll("[data-id]")].find((el) => el.dataset.id === desc.id && visible(el))
      : null)
    // Safe same-action fallback only for filter/tab controls, never for
    // destructive row actions (focus must not land on another Delete).
    || (["order-cat", "kitchen-station", "report-scope", "switch-check"].includes(desc.action)
      ? candidates.find(visible) : null)
    || (desc.roving ? rovingFocusFallback(desc) : null)
    || (desc.action?.startsWith("line-") ? $("check-lines") : null);
}
/* The focused row action is gone (its item was deleted, or its action
   became disabled): land on the same row position in the same table
   instead of dropping focus to <body> — but never on another row's
   Delete, where a stray Enter would delete a second item. */
function rovingFocusFallback(desc) {
  const buttons = [...document.querySelectorAll(`[data-roving="${desc.roving}"]`)]
    .filter((el) => !el.disabled && !el.closest("[hidden]"));
  if (!buttons.length) return desc.roving === "menu" ? $("search") : null;
  const rows = [...new Set(buttons.map((b) => b.closest("tr")))];
  const rowEl = rows[Math.min(rows.length - 1, Math.max(0, desc.row ?? 0))];
  const inRow = buttons.filter((b) => b.closest("tr") === rowEl);
  return inRow.find((b) => b.dataset.action === desc.action && desc.action !== "menu-delete")
    || inRow.find((b) => b.dataset.action !== "menu-delete")
    || inRow[0];
}
function restoreFocus(desc) {
  if (!desc) return;
  const active = document.activeElement;
  if (active && active !== document.body) return; // focus survived (static element)
  const target = findFocusTarget(desc);
  if (target) target.focus({ preventScroll: true });
}

const kpiCard = (label, value, note = "", tone = "") => `
  <div class="kpi ${tone}"><div class="kpi-label">${escapeHtml(label)}</div>
  <div class="kpi-value">${escapeHtml(value)}</div>
  ${note ? `<div class="kpi-note">${escapeHtml(note)}</div>` : ""}</div>`;

function renderTopbar() {
  const [title, subtitle] = VIEW_META[state.view];
  $("view-title").textContent = title;
  $("view-subtitle").textContent = subtitle;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const active = btn.dataset.view === state.view;
    btn.classList.toggle("active", active);
    if (active) btn.setAttribute("aria-current", "page"); else btn.removeAttribute("aria-current");
  });
  const happy = happyNow();
  const pill = $("happy-pill");
  pill.className = `pill ${happy ? "on" : "off"}`;
  pill.textContent = happy
    ? `Happy hour ON · −${state.settings.happyDiscount}% drinks & apps`
    : `Happy hour ${hourLabel(state.settings.happyStart)}–${hourLabel(state.settings.happyEnd)}`;
  $("happy-btn").textContent = state.happyOverride === null ? "Override" : "Follow clock";
  $("happy-btn").title = state.happyOverride === null
    ? "Manually turn happy hour on/off" : "Return happy hour to its schedule";
  $("happy-btn").setAttribute("aria-label", state.happyOverride === null
    ? "Override happy hour" : "Return happy hour to its schedule");
  const rolePill = $("role-pill");
  rolePill.textContent = state.role;
  rolePill.className = `pill pill-role ${state.role.toLowerCase()}`;
  $("pin").hidden = canServe();
  $("login-btn").hidden = canServe();
  $("logout-btn").hidden = !canServe();
  const openCount = state.checks.filter((c) => c.lines.length).length;
  const navChecks = $("nav-open-checks");
  navChecks.hidden = openCount === 0;
  navChecks.innerHTML = `${openCount}<span class="sr-only"> open checks</span>`;
  const activeTickets = state.kitchen.filter((t) => t.status !== "done").length;
  const navKitchen = $("nav-kitchen");
  navKitchen.hidden = activeTickets === 0;
  navKitchen.innerHTML = `${activeTickets}<span class="sr-only"> active tickets</span>`;
  $("clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

/* ----- Dashboard ----- */
function renderDashboard() {
  const _focus = captureFocus();
  $("demo-banner").hidden = !state.sales.some((s) => s.demo);
  const today = state.sales.filter((s) => isSameDay(s.at));
  const sum = summarize(today);
  const all = summarize(state.sales);
  const low = state.items.filter((i) => i.stock <= state.settings.lowStock);
  const out = state.items.filter((i) => i.stock === 0);
  const eightySixed = state.items.filter((i) => !i.available);
  const openChecks = state.checks.filter((c) => c.lines.length);
  const openValue = round2(openChecks.reduce((s, c) => s + checkTotals(c).total, 0));

  $("kpi-grid").innerHTML = [
    kpiCard("Revenue today", money(sum.revenue), `${sum.checks} check${sum.checks === 1 ? "" : "s"} closed`),
    kpiCard("Average check", money(sum.avgCheck), `${sum.itemsPerCheck} items per check`),
    kpiCard("Open checks", String(openChecks.length), openChecks.length ? `${money(openValue)} on tables` : "No tables seated"),
    kpiCard("Tips today", money(sum.tips), `Tax collected ${money(sum.tax)}`),
    kpiCard("86'd items", String(eightySixed.length),
      eightySixed.length ? eightySixed.slice(0, 2).map((i) => i.name).join(", ") : "Full menu available",
      eightySixed.length ? "bad" : ""),
    kpiCard("Low stock", String(low.length),
      out.length ? `${out.length} out of stock` : `At or below ${state.settings.lowStock} units`,
      low.length ? "warn" : ""),
  ].join("");

  $("dash-cat-chart").innerHTML = barChart(
    topEntries(sum.byCategory).map(([c, v]) => [c, round2(v)]), money);
  $("dash-hourly").innerHTML = barChart(
    Object.entries(sum.byHour).sort((a, b) => a[0] - b[0])
      .map(([h, v]) => [hourLabel(Number(h)), round2(v)]), money);
  // Revenue for each of the last 7 calendar days, oldest first.
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (6 - i));
    const label = i === 6 ? "Today"
      : day.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    const total = state.sales.filter((s) => isSameDay(s.at, day))
      .reduce((sum, s) => sum + (s.total || 0), 0);
    return [label, round2(total)];
  });
  $("dash-week").innerHTML = week.some(([, v]) => v > 0)
    ? barChart(week, money)
    : emptyState("No sales in the last 7 days", "Close a check and the week will chart here.", "i-chart");
  $("dash-top").innerHTML = rankList(topEntries(all.topItems), (n) => `× ${n}`);

  const alerts = [];
  out.forEach((i) => alerts.push(["bad", `${i.name} is out of stock and auto-86'd.`]));
  low.filter((i) => i.stock > 0).slice(0, 5)
    .forEach((i) => alerts.push(["warn", `${i.name} is low — ${i.stock} left.`]));
  eightySixed.filter((i) => i.stock > 0).slice(0, 3)
    .forEach((i) => alerts.push(["warn", `${i.name} is 86'd (stock ${i.stock}).`]));
  const ready = state.kitchen.filter((t) => t.status === "ready").length;
  if (ready) alerts.push(["good", `${ready} kitchen ticket${ready === 1 ? "" : "s"} ready to run.`]);
  $("dash-alerts").innerHTML = alerts.length
    ? alerts.slice(0, 7).map(([tone, text]) => `
        <div class="alert-line ${tone}">${icon(tone === "good" ? "i-check" : "i-alert")}<span>${escapeHtml(text)}</span></div>`).join("")
    : `<div class="alert-line good">${icon("i-check")}<span>All clear — menu available, stock healthy.</span></div>`;

  const avgPrice = state.items.length
    ? state.items.reduce((s, i) => s + i.price, 0) / state.items.length : 0;
  const byCat = {};
  state.items.forEach((i) => { byCat[i.category] = (byCat[i.category] || 0) + 1; });
  $("dash-menu-health").innerHTML = `<div class="stat-rows">
    <div class="stat-row"><span>Total items</span><b>${state.items.length}</b></div>
    <div class="stat-row"><span>Available</span><b>${state.items.length - eightySixed.length}</b></div>
    <div class="stat-row"><span>Average price</span><b>${money(avgPrice)}</b></div>
    <div class="stat-row"><span>Categories</span><b>${Object.keys(byCat).length}</b></div>
    <div class="stat-row"><span>Favorites / quick keys</span><b>${state.items.filter((i) => i.favorite).length}</b></div>
  </div>` + barChart(topEntries(byCat), (n) => String(n));

  const recent = [...state.sales].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);
  $("dash-recent").innerHTML = recent.length ? `
    <table class="data-table"><thead><tr>
      <th scope="col">Closed</th><th scope="col">Table</th><th scope="col" class="col-secondary">Server</th>
      <th scope="col">Items</th><th scope="col" class="col-secondary">Payment</th><th scope="col" class="num">Total</th>
    </tr></thead><tbody>
    ${recent.map((s) => `<tr>
      <td>${escapeHtml(new Date(s.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}${s.demo ? ` <span class="badge info">Demo</span>` : ""}</td>
      <td>${s.table ?? "—"}</td><td class="col-secondary">${escapeHtml(s.server || "—")}</td>
      <td>${(s.lines || []).reduce((n, l) => n + (l.qty || 1), 0)}</td>
      <td class="col-secondary">${escapeHtml(s.payment?.method || "—")}</td>
      <td class="num"><b>${money(s.total)}</b></td></tr>`).join("")}
    </tbody></table>`
    : emptyState("No closed checks yet", "Take an order, pay the check, and it will land here.");
  restoreFocus(_focus);
}

/* ----- Order ----- */
function renderOrder() {
  const _focus = captureFocus();
  const check = activeCheck();
  const happy = happyNow();

  // Category chips + favorites quick filter
  const counts = {};
  state.items.forEach((i) => { counts[i.category] = (counts[i.category] || 0) + 1; });
  const chips = ["All", "Favorites", ...CATEGORIES.filter((c) => counts[c])];
  $("order-cats").innerHTML = chips.map((cat) => `
    <button type="button" class="chip ${state.orderCat === cat ? "active" : ""}"
      data-action="order-cat" data-cat="${escapeHtml(cat)}" aria-pressed="${state.orderCat === cat}">
      ${cat === "Favorites" ? icon("i-star") : ""}${escapeHtml(cat)}
      <span class="chip-count">${cat === "All" ? state.items.length
        : cat === "Favorites" ? state.items.filter((i) => i.favorite).length : counts[cat]}</span>
    </button>`).join("");

  $("combo-row").innerHTML = COMBOS.map((combo, i) => `
    <button type="button" class="combo-btn" data-action="add-combo" data-index="${i}">
      <strong>${escapeHtml(combo.name)}</strong>
      <span>${escapeHtml(combo.parts.join(" · "))}</span>
      <span class="combo-price">${money(priceFor({ price: combo.price, category: "Combo" }, check.outlet, false, state.settings))}</span>
    </button>`).join("");

  const q = state.orderQuery.trim().toLowerCase();
  const visible = state.items.filter((item) => {
    const inCat = state.orderCat === "All"
      || (state.orderCat === "Favorites" ? item.favorite : item.category === state.orderCat);
    const inSearch = !q || `${item.name} ${item.category} ${item.sku}`.toLowerCase().includes(q);
    return inCat && inSearch;
  });
  $("order-grid").innerHTML = visible.length ? visible.map((item, itemIndex) => {
    const price = priceFor(item, check.outlet, happy, state.settings);
    const base = priceFor(item, check.outlet, false, state.settings);
    const discounted = price < base;
    return `
    <div class="item-card-wrap">
    <button type="button" class="item-card ${item.available ? "" : "is-86"}"
      data-action="add-item" data-id="${item.id}" tabindex="${itemIndex === 0 ? 0 : -1}"
      aria-keyshortcuts="f" ${item.available ? "" : 'aria-disabled="true"'}
      aria-label="Add ${escapeHtml(item.name)} to check, ${money(price)}${item.available ? "" : ", 86'd, unavailable"}">
      <span class="item-icon">${icon(CATEGORY_ICON[item.category] || "i-bowl")}</span>
      <span class="item-title">${escapeHtml(item.name)}</span>
      <span class="item-meta">
        <span>${escapeHtml(item.category)} · ${escapeHtml(item.station)}</span>
        ${item.available
          ? (item.stock <= state.settings.lowStock
            ? `<span class="badge warn">${item.stock} left</span>` : "")
          : `<span class="badge off">86'd</span>`}
      </span>
      <span class="item-price">${discounted ? `<span class="was">${money(base)}</span>` : ""}${money(price)}
        ${discounted ? `<span class="hh">Happy hr</span>` : ""}</span>
    </button>
    <button type="button" class="fav-btn ${item.favorite ? "is-fav" : ""}" data-action="toggle-fav" data-id="${item.id}" tabindex="-1"
      aria-label="${item.favorite ? "Remove" : "Add"} ${escapeHtml(item.name)} ${item.favorite ? "from" : "to"} favorites"
      aria-pressed="${item.favorite}">${icon("i-star")}</button>
    </div>`;
  }).join("")
    : emptyState("No items match", state.orderCat === "Favorites"
      ? "Star items to pin them here as quick keys." : "Try a different search or category.", "i-search");

  $("order-results").textContent = `${visible.length} item${visible.length === 1 ? "" : "s"} shown`;
  renderCheckPanel();
  restoreFocus(_focus);
}

function renderCheckPanel() {
  const _focus = captureFocus();
  const check = activeCheck();
  $("check-tabs").innerHTML = `<div class="check-tablist" role="tablist" aria-label="Open checks">`
    + state.checks.map((c) => `
    <button type="button" role="tab" aria-selected="${c.id === check.id}" aria-controls="check-lines"
      tabindex="${c.id === check.id ? 0 : -1}"
      class="check-tab ${c.id === check.id ? "active" : ""}" data-action="switch-check" data-id="${c.id}">
      Table ${c.table}${c.lines.length ? `<span class="tab-total">${money(checkTotals(c).total)}</span>` : ""}
    </button>`).join("") + `</div>
    <button type="button" class="check-tab check-tab-new" data-action="new-check">${icon("i-plus")} New check</button>`;

  // Sync meta inputs without clobbering the field being typed in.
  const sync = (id, value) => { const el = $(id); if (document.activeElement !== el) el.value = value; };
  sync("table-num", check.table);
  sync("server-name", check.server);
  sync("guest-count", check.guests);
  sync("outlet", check.outlet);
  sync("tip", String(check.tipPct));
  sync("discount", check.discountPct);
  sync("split", check.split);

  $("check-lines").innerHTML = check.lines.length ? check.lines.map((line) => `
    <div class="check-line">
      <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(line.name)}">
        <button type="button" data-action="line-dec" data-id="${line.id}" aria-label="Decrease quantity of ${escapeHtml(line.name)}">−</button>
        <span class="qty-val" aria-live="polite">${line.qty}</span>
        <button type="button" data-action="line-inc" data-id="${line.id}" aria-label="Increase quantity of ${escapeHtml(line.name)}">+</button>
      </div>
      <div class="check-line-main">
        <div class="check-line-name">${escapeHtml(line.name)}
          ${line.sentQty >= line.qty ? `<span class="badge info">fired</span>`
            : line.sentQty > 0 ? `<span class="badge warn">${line.qty - line.sentQty} to fire</span>` : ""}</div>
        ${line.mods.length ? `<div class="check-line-mods">${escapeHtml(line.mods.join(", "))}</div>` : ""}
        ${line.note ? `<div class="check-line-note">“${escapeHtml(line.note)}”</div>` : ""}
        <div class="check-line-mods">${money(line.unitPrice)} each · ${escapeHtml(line.station)}</div>
      </div>
      <span class="check-line-price">${money(line.unitPrice * line.qty)}</span>
      <button type="button" class="line-remove" data-action="line-remove" data-id="${line.id}"
        aria-label="Remove ${escapeHtml(line.name)} from check">${icon("i-x")}</button>
    </div>`).join("")
    : `<div class="check-empty">No items yet.<br>Tap a menu item or combo to start the check.</div>`;

  const t = checkTotals(check);
  const perPerson = check.split > 1 ? round2(t.total / check.split) : null;
  const totalsHtml = `
    <div class="total-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
    ${t.discount ? `<div class="total-row"><span>Discount (${check.discountPct}%)</span><span class="neg">−${money(t.discount)}</span></div>` : ""}
    <div class="total-row"><span>Tax (${state.settings.taxRate}%)</span><span>${money(t.tax)}</span></div>
    <div class="total-row"><span>Tip (${check.tipPct}%)</span><span>${money(t.tip)}</span></div>
    <div class="total-row grand"><span>Total</span><span>${money(t.total)}</span></div>
    ${perPerson ? `<div class="total-row"><span>Split ${check.split} ways</span><span><b>${money(perPerson)}</b> / person</span></div>` : ""}`;
  if ($("check-totals").innerHTML !== totalsHtml) $("check-totals").innerHTML = totalsHtml;

  $("order-hint").textContent = canServe()
    ? `${OUTLETS[check.outlet].label} pricing · Table ${check.table} · ${check.guests} guest${check.guests === 1 ? "" : "s"}`
    : "Browsing as Guest — log in with a staff PIN to send to kitchen or take payment.";
  restoreFocus(_focus);
}

/* ----- Menu ----- */
function renderMenu() {
  const _focus = captureFocus();
  const q = state.menuQuery.trim().toLowerCase();
  const visible = state.items.filter((item) =>
    (!state.menuCat || item.category === state.menuCat)
    && (!q || `${item.name} ${item.category} ${item.sku}`.toLowerCase().includes(q)));
  const stop = resolveRovingStop(visible, MENU_ROW_ACTIONS,
    (item, action) => action !== "menu-add" || item.available, rovingStops.menu);
  const tab = (item, action) =>
    stop && String(item.id) === stop.id && action === stop.action ? 0 : -1;
  $("items-body").innerHTML = visible.map((item) => `
    <tr>
      <td><span class="item-name">${item.favorite ? "★ " : ""}${escapeHtml(item.name)}</span>
        <div class="item-sub">${escapeHtml(item.category)} · ${escapeHtml(item.station)} · stock ${item.stock}${item.modifiers ? ` · ${escapeHtml(item.modifiers)}` : ""}</div></td>
      <td class="col-secondary">${escapeHtml(item.category)}</td>
      <td class="num"><b>${money(item.price)}</b></td>
      <td class="col-secondary">${escapeHtml(item.sku || "—")}</td>
      <td class="num col-stock ${item.stock === 0 ? "stock-out" : item.stock <= state.settings.lowStock ? "stock-low" : ""}">${item.stock}</td>
      <td><span class="badge ${item.available ? "on" : "off"}">${item.available ? "Available" : "86'd"}</span></td>
      <td><div class="row-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="menu-add" data-id="${item.id}" data-roving="menu" tabindex="${tab(item, "menu-add")}" aria-label="Add ${escapeHtml(item.name)} to check" ${item.available ? "" : "disabled"}>Add</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="menu-edit" data-id="${item.id}" data-roving="menu" tabindex="${tab(item, "menu-edit")}" aria-label="Edit ${escapeHtml(item.name)}">Edit</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="menu-toggle" data-id="${item.id}" data-roving="menu" tabindex="${tab(item, "menu-toggle")}" aria-label="${item.available ? "86" : "Restore"} ${escapeHtml(item.name)}">${item.available ? "86" : "Restore"}</button>
        <button type="button" class="btn btn-ghost btn-sm btn-danger-ghost" data-action="menu-delete" data-id="${item.id}" data-roving="menu" tabindex="${tab(item, "menu-delete")}" aria-label="Delete ${escapeHtml(item.name)}">Delete</button>
      </div></td>
    </tr>`).join("");
  $("menu-empty").hidden = visible.length > 0;
  $("menu-table-hint").hidden = visible.length === 0;
  $("count").textContent = `· ${visible.length} of ${state.items.length}`;
  const avg = state.items.length ? state.items.reduce((s, i) => s + i.price, 0) / state.items.length : 0;
  $("summary").textContent =
    `${state.items.filter((i) => i.available).length} available · ${state.items.filter((i) => !i.available).length} 86'd · average price ${money(avg)}`;
  $("menu-form-hint").textContent = isManager()
    ? "Manager mode: price changes are written to the audit log."
    : "Menu edits need a Manager login. Servers can 86 / restore items.";
  restoreFocus(_focus);
}

/* ----- Kitchen ----- */
const TICKET_FLOW = { new: ["preparing", "Start preparing"], preparing: ["ready", "Mark ready"], ready: ["done", "Bump — served"] };
function renderKitchen() {
  const _focus = captureFocus();
  const stations = ["All", ...STATIONS];
  $("kitchen-stations").innerHTML = stations.map((s) => `
    <button type="button" class="chip ${state.kitchenStation === s ? "active" : ""}"
      data-action="kitchen-station" data-station="${s}" aria-pressed="${state.kitchenStation === s}">${s}</button>`).join("");

  const sorted = [...state.kitchen].sort((a, b) => {
    const rank = { new: 0, preparing: 1, ready: 2, done: 3 };
    return rank[a.status] - rank[b.status] || new Date(a.createdAt) - new Date(b.createdAt);
  });
  const visible = sorted.filter((ticket) =>
    state.kitchenStation === "All" || ticket.items.some((i) => i.station === state.kitchenStation));
  const active = state.kitchen.filter((t) => t.status !== "done").length;
  $("kitchen-summary").textContent = active
    ? `${active} active ticket${active === 1 ? "" : "s"}` : "Queue is clear";

  $("kitchen-board").innerHTML = visible.length ? visible.map((ticket) => {
    const mins = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 60000);
    const late = ticket.status !== "done" && mins >= 10;
    const items = state.kitchenStation === "All"
      ? ticket.items : ticket.items.filter((i) => i.station === state.kitchenStation);
    const flow = TICKET_FLOW[ticket.status];
    return `
    <article class="ticket status-${ticket.status} ${late ? "late" : ""}">
      <div class="ticket-head">
        <div>
          <div class="ticket-title">Table ${ticket.table}
            <span class="badge ${ticket.status === "ready" ? "on" : ticket.status === "done" ? "neutral" : ticket.status === "preparing" ? "warn" : "info"}">${ticket.status}</span></div>
          <div class="ticket-sub">${escapeHtml(OUTLETS[ticket.outlet]?.label || "Café")}${ticket.server ? ` · ${escapeHtml(ticket.server)}` : ""} · fired ${timeAgo(ticket.createdAt)}</div>
        </div>
        <span class="ticket-timer ${late ? "late" : ""}" aria-label="${mins} minute${mins === 1 ? "" : "s"} elapsed${late ? ", late" : ""}">${icon("i-clock")}<span aria-hidden="true">${mins}m</span></span>
      </div>
      <ul class="ticket-items">
        ${items.map((i) => `<li><span class="ticket-qty">${i.qty}×</span>${escapeHtml(i.name)}
          <span class="badge neutral">${escapeHtml(i.station)}</span>
          ${i.mods.length ? `<span class="ticket-mods">${escapeHtml(i.mods.join(", "))}</span>` : ""}
          ${i.note ? `<span class="ticket-note">“${escapeHtml(i.note)}”</span>` : ""}</li>`).join("")}
      </ul>
      ${flow
        ? `<button type="button" class="btn ${ticket.status === "ready" ? "btn-primary" : "btn-secondary"}"
             data-action="ticket-advance" data-id="${ticket.id}">${flow[1]}</button>`
        : `<button type="button" class="btn btn-ghost" data-action="ticket-recall" data-id="${ticket.id}">Recall ticket</button>`}
    </article>`;
  }).join("")
    : emptyState("No tickets in the queue",
      "Send items from the Order view and they will fire here by station.", "i-bell");
  restoreFocus(_focus);
}

/* ----- Reports ----- */
function renderReports() {
  const _focus = captureFocus();
  const scoped = state.reportScope === "today"
    ? state.sales.filter((s) => isSameDay(s.at)) : state.sales;
  const sum = summarize(scoped);
  document.querySelectorAll("[data-action='report-scope']").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.scope === state.reportScope);
    btn.setAttribute("aria-pressed", String(btn.dataset.scope === state.reportScope));
  });
  const demoCount = scoped.filter((s) => s.demo).length;
  $("report-note").textContent = [
    demoCount ? `Includes ${demoCount} demo sample check${demoCount === 1 ? "" : "s"} — clear them from the Dashboard.` : "",
    sum.legacy
      ? `${sum.legacy} check${sum.legacy === 1 ? "" : "s"} predate the upgrade — revenue and items only, no tax/tip/category detail.`
      : "",
  ].filter(Boolean).join(" ");

  $("report-kpis").innerHTML = [
    kpiCard("Revenue", money(sum.revenue), `${sum.checks} checks closed`),
    kpiCard("Average check", money(sum.avgCheck), `${sum.itemsPerCheck} items per check`),
    kpiCard("Items sold", String(sum.itemsSold), ""),
    kpiCard("Tax collected", money(sum.tax), `at ${state.settings.taxRate}%`),
    kpiCard("Tips", money(sum.tips), sum.revenue ? `${Math.round(sum.tips / sum.revenue * 100)}% of revenue` : ""),
    kpiCard("Discounts", money(sum.discount), `${sum.comps} comp${sum.comps === 1 ? "" : "s"} · ${money(sum.voids)} voided`),
  ].join("");

  $("report-cat").innerHTML = barChart(
    topEntries(sum.byCategory).map(([c, v]) => [c, round2(v)]), money);
  $("report-hourly").innerHTML = barChart(
    Object.entries(sum.byHour).sort((a, b) => a[0] - b[0])
      .map(([h, v]) => [hourLabel(Number(h)), round2(v)]), money);
  $("report-top").innerHTML = rankList(topEntries(sum.topItems, 8), (n) => `× ${n}`);

  const payEntries = Object.entries(sum.payments).sort((a, b) => b[1].amount - a[1].amount);
  $("report-payments").innerHTML = payEntries.length ? `<div class="stat-rows">
    ${payEntries.map(([method, p]) => `
      <div class="stat-row"><span>${escapeHtml(method)} · ${p.count} check${p.count === 1 ? "" : "s"}</span><b>${money(p.amount)}</b></div>`).join("")}
    <div class="stat-row"><span>Gross subtotal</span><b>${money(sum.subtotal)}</b></div>
    <div class="stat-row"><span>Discounts &amp; comps</span><b>−${money(sum.discount)}</b></div>
    <div class="stat-row"><span>Voided items</span><b>${money(sum.voids)}</b></div>
    </div>`
    : emptyState("No payments yet", "Close a check to see the payment mix.", "i-chart");

  renderReportMetrics(scoped, demoCount);
  renderZReport();
  restoreFocus(_focus);
}

/* Deeper metrics from stored check fields only, labelled with their
   basis. Station/prep times are deliberately absent: tickets store
   no per-status timestamps, so they cannot be computed honestly. */
function renderReportMetrics(scoped, demoCount) {
  const m = reportingMetrics(scoped);
  const pct = (r) => `${(r * 100).toFixed(1)}%`;
  if (!m.checks) {
    const empty = emptyState("No detailed check data in range",
      "Rates and mix need modern closed checks; legacy records don't store the fields.", "i-chart");
    $("report-rates").innerHTML = empty;
    $("report-mix").innerHTML = empty;
    return;
  }
  const topMod = topEntries(m.topModifiers, 1)[0];
  $("report-rates").innerHTML = `<div class="stat-rows">
    <div class="stat-row"><span>Recorded voids (manager “Void last”)</span><b>${money(m.voidAmount)} · ${pct(m.voidRate)} of gross · ${pct(m.voidCheckRate)} of checks</b></div>
    <div class="stat-row"><span>Comps</span><b>${m.compChecks} check${m.compChecks === 1 ? "" : "s"} · ${pct(m.compRate)} of checks · ${money(m.compAmount)} (${pct(m.compAmountRate)} of gross)</b></div>
    <div class="stat-row"><span>Discounts (excl. comps)</span><b>${money(m.discountAmount)} · ${pct(m.discountRate)} of non-comp gross · ${m.discountChecks} checks</b></div>
    <div class="stat-row"><span>Tip rate</span><b>${pct(m.tipRate)} of discounted subtotal</b></div>
    <div class="stat-row"><span>Modifier attach</span><b>${pct(m.modifierAttachRate)} of items${topMod ? ` · top: ${escapeHtml(topMod[0])} × ${topMod[1]}` : ""}</b></div>
    <div class="stat-row"><span>Split checks</span><b>${m.splitChecks} · ${pct(m.splitRate)} of checks</b></div>
    <div class="stat-row"><span>Party size</span><b>${m.avgPartySize} avg guests · ${money(m.revenuePerGuest)} revenue per guest</b></div>
    </div>
    <p class="hint" style="margin-top:10px">Based on ${m.checks} detailed check${m.checks === 1 ? "" : "s"} in range${m.legacyExcluded ? `; ${m.legacyExcluded} legacy check${m.legacyExcluded === 1 ? "" : "s"} excluded (fields not stored)` : ""}${demoCount ? "; includes demo sample checks" : ""}.
    Voids count only recorded manager voids — line removals aren't captured as voids.
    No station/prep times are shown: tickets don't store per-status timestamps yet.</p>`;

  const mixRows = (title, entries, format) => entries.length ? `
    <h3 style="margin:14px 0 4px;font-size:14.5px">${title}</h3>
    <div class="stat-rows">${entries.map(format).join("")}</div>` : "";
  $("report-mix").innerHTML =
    mixRows("By outlet", Object.entries(m.byOutlet).sort((a, b) => b[1].revenue - a[1].revenue),
      ([key, o]) => `<div class="stat-row"><span>${escapeHtml(OUTLETS[key]?.label || key)} · ${o.checks} checks</span><b>${money(o.revenue)} · ${money(o.checks ? o.revenue / o.checks : 0)} avg</b></div>`)
    + mixRows("By station (items fired to station)", Object.entries(m.byStation).sort((a, b) => b[1].revenue - a[1].revenue),
      ([station, o]) => `<div class="stat-row"><span>${escapeHtml(station)} · ${o.items} items</span><b>${money(o.revenue)}</b></div>`)
    + mixRows("By server", Object.entries(m.byServer).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5),
      ([server, o]) => `<div class="stat-row"><span>${escapeHtml(server)} · ${o.checks} checks</span><b>${money(o.revenue)} · ${money(o.tips)} tips</b></div>`)
    + `<p class="hint" style="margin-top:10px">Combo meals are stored as one Grill line, so their items and revenue attribute to Grill. Blank server names group as “Unspecified”.</p>`;
}

function zPeriodSales() {
  const start = state.settings.lastZAt
    ? new Date(state.settings.lastZAt)
    : new Date(new Date().setHours(0, 0, 0, 0));
  return { start, sales: state.sales.filter((s) => new Date(s.at) > start) };
}
function renderZReport() {
  const { start, sales } = zPeriodSales();
  const sum = summarize(sales);
  $("z-report").innerHTML = `
    <p class="hint" style="margin-bottom:10px">Current period since
      ${escapeHtml(start.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}
      ${state.settings.lastZAt ? "(last Z-out)" : "(start of today)"}.</p>
    <div class="stat-rows">
      <div class="stat-row"><span>Checks closed</span><b>${sum.checks}</b></div>
      <div class="stat-row"><span>Gross subtotal</span><b>${money(sum.subtotal)}</b></div>
      <div class="stat-row"><span>Discounts &amp; comps</span><b>−${money(sum.discount)}</b></div>
      <div class="stat-row"><span>Tax collected</span><b>${money(sum.tax)}</b></div>
      <div class="stat-row"><span>Tips</span><b>${money(sum.tips)}</b></div>
      <div class="stat-row"><span>Net revenue</span><b>${money(sum.revenue)}</b></div>
      <div class="stat-row"><span>Average check</span><b>${money(sum.avgCheck)}</b></div>
    </div>`;
  $("z-history").innerHTML = state.zreports.length ? `
    <h3 style="margin:16px 0 8px;font-size:14.5px">Previous Z-outs</h3>
    <div class="stat-rows">${[...state.zreports].reverse().slice(0, 5).map((z) => `
      <div class="stat-row"><span>${escapeHtml(new Date(z.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}
        · ${z.checks} checks${z.demo ? ` <span class="badge info">Demo</span>` : ""}</span><b>${money(z.revenue)}</b></div>`).join("")}</div>` : "";
}

/* ----- Admin ----- */
function renderAdmin() {
  const _focus = captureFocus();
  const s = state.settings;
  const sync = (id, value) => { const el = $(id); if (document.activeElement !== el) el.value = value; };
  sync("set-tax", s.taxRate);
  sync("set-lowstock", s.lowStock);
  sync("set-happy-start", String(s.happyStart));
  sync("set-happy-end", String(s.happyEnd));
  sync("set-happy-discount", s.happyDiscount);
  $("settings-hint").textContent = isManager()
    ? "Changes apply immediately to new pricing and totals."
    : "Settings are read-only until a Manager logs in.";

  const reorder = state.items
    .filter((i) => i.stock <= s.lowStock)
    .sort((a, b) => a.stock - b.stock);
  $("reorder-summary").innerHTML = reorder.length
    ? `<p style="margin-bottom:12px"><span class="badge warn">${reorder.length} item${reorder.length === 1 ? "" : "s"} to reorder</span>
       <span class="muted"> Suggested order brings each item back to ${s.lowStock * 3} units.</span></p>`
    : `<p style="margin-bottom:12px"><span class="badge on">Inventory healthy</span>
       <span class="muted"> Nothing at or below ${s.lowStock} units.</span></p>`;

  const sorted = [...state.items].sort((a, b) =>
    a.stock - b.stock || a.name.localeCompare(b.name));
  $("inventory-table-hint").hidden = sorted.length === 0;
  const stop = resolveRovingStop(sorted, INVENTORY_ROW_ACTIONS,
    () => true, rovingStops.inventory);
  const tab = (item, action) =>
    stop && String(item.id) === stop.id && action === stop.action ? 0 : -1;
  $("inventory-wrap").innerHTML = `
    <table class="data-table inventory-table" aria-label="Inventory" aria-describedby="inventory-table-hint"><thead><tr>
      <th scope="col">Item</th><th scope="col" class="col-secondary">Category</th><th scope="col" class="col-secondary">Station</th>
      <th scope="col" class="num">Stock</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Adjust</span></th>
    </tr></thead><tbody>
    ${sorted.map((item) => `<tr>
      <td><span class="item-name">${escapeHtml(item.name)}</span>
        <div class="item-sub">${escapeHtml(item.category)} · ${escapeHtml(item.station)}${item.sku ? ` · ${escapeHtml(item.sku)}` : ""}</div></td>
      <td class="col-secondary">${escapeHtml(item.category)}</td>
      <td class="col-secondary">${escapeHtml(item.station)}</td>
      <td class="num ${item.stock === 0 ? "stock-out" : item.stock <= s.lowStock ? "stock-low" : ""}"><b>${item.stock}</b></td>
      <td>${item.stock === 0 ? `<span class="badge off">Out · 86'd</span>`
        : item.stock <= s.lowStock ? `<span class="badge warn">Reorder ${Math.max(1, s.lowStock * 3 - item.stock)}</span>`
        : `<span class="badge on">OK</span>`}</td>
      <td><div class="row-actions">
        <span class="qty-stepper">
          <button type="button" data-action="stock-dec" data-id="${item.id}" data-roving="inventory" tabindex="${tab(item, "stock-dec")}" aria-label="Decrease stock of ${escapeHtml(item.name)}">−</button>
          <button type="button" data-action="stock-inc" data-id="${item.id}" data-roving="inventory" tabindex="${tab(item, "stock-inc")}" aria-label="Increase stock of ${escapeHtml(item.name)}">+</button>
          <button type="button" data-action="stock-restock" data-id="${item.id}" data-roving="inventory" tabindex="${tab(item, "stock-restock")}" aria-label="Restock ${escapeHtml(item.name)}"
            style="width:auto;padding:0 9px;font-size:12.5px">Restock</button>
        </span>
      </div></td></tr>`).join("")}
    </tbody></table>`;

  $("audit-list").innerHTML = state.audit.length ? state.audit.slice(0, 40).map((entry) => `
    <div class="audit-row">
      <span class="audit-time">${entry.at
        ? escapeHtml(new Date(entry.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))
        : "—"}</span>
      <span class="badge neutral audit-role">${escapeHtml(entry.role || "—")}</span>
      <span class="audit-msg">${escapeHtml(entry.msg)}</span>
    </div>`).join("")
    : emptyState("No audit entries yet", "Logins, price changes, voids and manager actions log here.", "i-book");
  restoreFocus(_focus);
}

const RENDERERS = {
  dashboard: renderDashboard,
  order: renderOrder,
  menu: renderMenu,
  kitchen: renderKitchen,
  reports: renderReports,
  admin: renderAdmin,
};
function render() {
  renderTopbar();
  RENDERERS[state.view]();
}
function setView(view, focusHeading = false) {
  state.view = view;
  Object.keys(VIEW_META).forEach((key) => { $(`view-${key}`).hidden = key !== view; });
  render();
  $("content").scrollIntoView({ block: "start" });
  if (focusHeading) $("view-title").focus({ preventScroll: true });
}

/* ---------- 9. Toasts, storage warning & modal ---------- */
// Persistent (not a toast): shown on every failed store.write until
// dismissed, and reappears on the next failure after a dismissal.
function showStorageWarning() {
  const banner = $("storage-warning");
  if (banner) banner.hidden = false;
}
function toast(message, tone = "info") {
  const el = document.createElement("div");
  el.className = `toast ${tone}`;
  el.setAttribute("role", tone === "error" ? "alert" : "status");
  el.innerHTML = `${icon(tone === "error" ? "i-alert" : tone === "success" ? "i-check" : "i-bell")}<span>${escapeHtml(message)}</span>`;
  $("toasts").appendChild(el);
  setTimeout(() => { el.classList.add("leaving"); setTimeout(() => el.remove(), 320); }, 3600);
}

let modalOpener = null;
function openModal(title, bodyHtml, buttons, { focusIndex = null } = {}) {
  modalOpener = captureFocus();
  const dialog = $("modal");
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = bodyHtml;
  const foot = $("modal-foot");
  foot.innerHTML = "";
  buttons.forEach(({ label, className = "btn-ghost", onClick }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${className}`;
    btn.textContent = label;
    btn.addEventListener("click", () => onClick && onClick());
    foot.appendChild(btn);
  });
  if (!dialog.open) dialog.showModal();
  const first = focusIndex !== null
    ? foot.children[focusIndex]
    : $("modal-body").querySelector("input, select, button") || foot.querySelector(".btn-primary");
  if (first) first.focus();
}
function closeModal() {
  const dialog = $("modal");
  if (dialog.open) dialog.close();
  // Native dialog usually restores focus to the opener, but the opener
  // may have been re-created by a render in between; restore by
  // descriptor if focus ended up on <body> and no new modal opened.
  const opener = modalOpener;
  setTimeout(() => { if (!$("modal").open) restoreFocus(opener); }, 0);
}
function confirmDialog(title, message, confirmLabel = "Confirm") {
  return new Promise((resolve) => {
    $("modal").addEventListener("close", () => resolve(false), { once: true });
    // Focus Cancel, not the destructive confirm, so Enter is safe.
    openModal(title, `<p>${escapeHtml(message)}</p>`, [
      { label: "Cancel", onClick: () => { closeModal(); resolve(false); } },
      { label: confirmLabel, className: "btn-primary", onClick: () => { closeModal(); resolve(true); } },
    ], { focusIndex: 0 });
  });
}

function requireServe(actionLabel) {
  if (canServe()) return true;
  toast(`Log in with a staff PIN to ${actionLabel}.`, "error");
  $("pin").focus();
  return false;
}
function requireManager(actionLabel) {
  if (isManager()) return true;
  toast(`Manager login required to ${actionLabel}.`, "error");
  if (!canServe()) $("pin").focus();
  return false;
}

/* ---------- 10. Order actions ---------- */
function addLineToCheck(line) {
  const check = activeCheck();
  const signature = [line.itemId || line.name, line.mods.join("|"), line.note, line.unitPrice].join("::");
  const existing = check.lines.find((l) => l.signature === signature);
  if (existing) existing.qty += line.qty;
  else check.lines.push({ id: uid(), sentQty: 0, signature, ...line });
  persist.checks();
  render();
}

function openModifierPicker(item) {
  const check = activeCheck();
  const happy = happyNow();
  const basePrice = priceFor(item, check.outlet, happy, state.settings);
  const mods = parseModifiers(item.modifiers);
  let qty = 1;
  const body = `
    <p class="muted">${escapeHtml(item.category)} · ${escapeHtml(item.station)} station ·
      ${money(basePrice)} at ${escapeHtml(OUTLETS[check.outlet].label)}${happy && basePrice < priceFor(item, check.outlet, false, state.settings) ? " · happy-hour price" : ""}</p>
    ${mods.length ? mods.map((mod, i) => `
      <label class="mod-option">
        <input type="checkbox" class="mod-check" data-index="${i}">
        <span>${escapeHtml(mod.label.replace(/\+\$?\s*[0-9.]+$/, "").trim())}</span>
        ${mod.extra ? `<span class="mod-price">+${money(mod.extra)}</span>` : ""}
      </label>`).join("") : `<p class="hint">No modifiers programmed for this item.</p>`}
    <label>Kitchen note
      <input id="line-note" type="text" placeholder="e.g. Allergy: no nuts" autocomplete="off">
    </label>
    <div style="display:flex;align-items:center;gap:14px">
      <span style="font-weight:700">Quantity</span>
      <span class="qty-stepper">
        <button type="button" id="qty-dec" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
        <span class="qty-val" id="qty-val" aria-live="polite">1</span>
        <button type="button" id="qty-inc" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
      </span>
      <span style="margin-left:auto;font-weight:800;font-size:17px" id="line-total" aria-live="polite">${money(basePrice)}</span>
    </div>`;
  const refreshTotal = () => {
    const extra = [...document.querySelectorAll(".mod-check:checked")]
      .reduce((sum, box) => sum + mods[Number(box.dataset.index)].extra, 0);
    $("qty-val").textContent = qty;
    $("line-total").textContent = money((basePrice + extra) * qty);
  };
  openModal(`Add ${item.name}`, body, [
    { label: "Cancel", onClick: closeModal },
    {
      label: "Add to check", className: "btn-primary",
      onClick: () => {
        const chosen = [...document.querySelectorAll(".mod-check:checked")]
          .map((box) => mods[Number(box.dataset.index)]);
        const extra = chosen.reduce((sum, m) => sum + m.extra, 0);
        const note = $("line-note").value.trim(); // read before closing
        closeModal();
        addLineToCheck({
          itemId: item.id, name: item.name, category: item.category, station: item.station,
          unitPrice: round2(basePrice + extra), qty,
          mods: chosen.map((m) => m.label), note,
          components: null,
        });
        toast(`${qty}× ${item.name} added to Table ${check.table}.`, "success");
      },
    },
  ]);
  document.querySelectorAll(".mod-check").forEach((box) =>
    box.addEventListener("change", refreshTotal));
  $("qty-dec").addEventListener("click", () => { qty = Math.max(1, qty - 1); refreshTotal(); });
  $("qty-inc").addEventListener("click", () => { qty = Math.min(50, qty + 1); refreshTotal(); });
}

function sendToKitchen() {
  if (!requireServe("send to kitchen")) return;
  const check = activeCheck();
  const pending = check.lines.filter((l) => l.qty > l.sentQty);
  if (!pending.length) { toast("Nothing new to fire — everything is already in the kitchen."); return; }
  state.kitchen.unshift({
    id: uid(), checkId: check.id, table: check.table, server: check.server,
    outlet: check.outlet, status: "new", createdAt: new Date().toISOString(),
    items: pending.map((l) => ({
      name: l.name, qty: l.qty - l.sentQty, station: l.station,
      mods: [...l.mods], note: l.note,
    })),
  });
  pending.forEach((l) => { l.sentQty = l.qty; });
  state.kitchen = state.kitchen.slice(0, 100);
  persist.kitchen(); persist.checks();
  audit(`Fired ${pending.length} line(s) to kitchen for Table ${check.table}`);
  render();
  toast(`Ticket fired for Table ${check.table} — ${pending.reduce((n, l) => n + l.qty, 0)} item(s).`, "success");
}

function receiptText(check, totals, payment) {
  const lines = check.lines.map((l) =>
    `${l.qty}× ${l.name.padEnd(24).slice(0, 24)} ${money(l.unitPrice * l.qty).padStart(8)}`
    + (l.mods.length ? `\n     ${l.mods.join(", ")}` : "")
    + (l.note ? `\n     Note: ${l.note}` : "")).join("\n");
  return [
    "POS MENU MANAGER",
    `${OUTLETS[check.outlet].label} · Table ${check.table}${check.server ? ` · Server: ${check.server}` : ""}`,
    new Date().toLocaleString(),
    "--------------------------------",
    lines,
    "--------------------------------",
    `Subtotal${money(totals.subtotal).padStart(24)}`,
    totals.discount ? `Discount (${check.discountPct}%)${("-" + money(totals.discount)).padStart(19)}` : null,
    `Tax (${state.settings.taxRate}%)${money(totals.tax).padStart(21)}`,
    `Tip (${check.tipPct}%)${money(totals.tip).padStart(24)}`,
    `TOTAL${money(totals.total).padStart(27)}`,
    check.split > 1 ? `Split ${check.split} ways: ${money(totals.total / check.split)} / person` : null,
    payment ? `Paid by ${payment.method}${payment.tendered ? ` · Tendered ${money(payment.tendered)} · Change ${money(payment.change)}` : ""}` : null,
    "--------------------------------",
    "Thank you!",
    "(Sample demo data)",
  ].filter(Boolean).join("\n");
}
function printText(text) {
  $("print-area").textContent = text;
  window.print();
}

function openPayment() {
  if (!requireServe("take payment")) return;
  const check = activeCheck();
  if (!check.lines.length) { toast("The check is empty — add items first.", "error"); return; }
  const totals = checkTotals(check);
  let method = "Card";
  openModal(`Pay Table ${check.table} — ${money(totals.total)}`, `
    <div class="pay-methods" role="group" aria-label="Payment method">
      <button type="button" class="pay-method active" data-method="Card" aria-pressed="true">Card</button>
      <button type="button" class="pay-method" data-method="Cash" aria-pressed="false">Cash</button>
    </div>
    <label id="tendered-wrap" hidden>Amount tendered ($)
      <input id="tendered" type="number" min="0" step="0.01" inputmode="decimal" placeholder="${totals.total.toFixed(2)}">
    </label>
    <p class="change-line" id="change-line" aria-live="polite" hidden></p>
    <p class="hint">Subtotal ${money(totals.subtotal)} · Tax ${money(totals.tax)} · Tip ${money(totals.tip)}${totals.discount ? ` · Discount −${money(totals.discount)}` : ""}</p>
  `, [
    { label: "Cancel", onClick: closeModal },
    {
      label: `Charge ${money(totals.total)}`, className: "btn-primary",
      onClick: () => {
        const tendered = method === "Cash" ? Number($("tendered").value || totals.total) : null;
        if (method === "Cash" && tendered < totals.total) {
          toast(`Tendered amount is short by ${money(totals.total - tendered)}.`, "error");
          return;
        }
        closeModal();
        closeCheck(method, tendered);
      },
    },
  ]);
  document.querySelectorAll(".pay-method").forEach((btn) => {
    btn.addEventListener("click", () => {
      method = btn.dataset.method;
      document.querySelectorAll(".pay-method").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      $("tendered-wrap").hidden = method !== "Cash";
      $("change-line").hidden = method !== "Cash";
      if (method === "Cash") $("tendered").focus();
    });
  });
  $("tendered").addEventListener("input", (e) => {
    const tendered = Number(e.target.value || 0);
    $("change-line").textContent = tendered >= totals.total
      ? `Change due: ${money(tendered - totals.total)}`
      : `Short by ${money(totals.total - tendered)}`;
  });
}

function decrementStock(name, qty) {
  const item = state.items.find((i) => i.name === name);
  if (!item) return;
  item.stock = Math.max(0, item.stock - qty);
  if (item.stock === 0 && item.available) {
    item.available = false;
    audit(`Auto-86: ${item.name} is out of stock`);
  }
}
function closeCheck(method, tendered) {
  const check = activeCheck();
  const totals = checkTotals(check);
  const payment = {
    method,
    tendered: tendered ?? null,
    change: tendered !== null && tendered !== undefined ? round2(tendered - totals.total) : null,
  };
  check.lines.forEach((line) => {
    if (line.components) line.components.forEach((name) => decrementStock(name, line.qty));
    else decrementStock(line.name, line.qty);
  });
  const purgedDemo = purgeDemoSales("first-real-check");
  state.sales.push({
    id: uid(), at: new Date().toISOString(),
    table: check.table, server: check.server, guests: check.guests, outlet: check.outlet,
    subtotal: totals.subtotal, discount: totals.discount, discountPct: check.discountPct,
    tax: totals.tax, tip: totals.tip, tipPct: check.tipPct, total: totals.total,
    split: check.split, voidTotal: round2(check.voidTotal || 0), comped: check.comped === true,
    payment,
    lines: check.lines.map((l) => ({
      name: l.name, category: l.category, station: l.station,
      qty: l.qty, unitPrice: l.unitPrice, mods: [...l.mods],
    })),
  });
  const receipt = receiptText(check, totals, payment);
  audit(`Closed Table ${check.table} check ${money(totals.total)} (${method})`);
  state.checks = state.checks.filter((c) => c.id !== check.id);
  if (!state.checks.length) state.checks = [newCheck(check.table)];
  state.activeCheckId = state.checks[0].id;
  persist.sales(); persist.items(); persist.checks();
  render();
  openModal("Check closed", `<pre style="font-family:var(--mono);font-size:13px;white-space:pre-wrap;margin:0">${escapeHtml(receipt)}</pre>`, [
    { label: "Done", onClick: closeModal },
    { label: "Print receipt", className: "btn-primary", onClick: () => printText(receipt) },
  ], { focusIndex: 0 });
  toast(`Table ${check.table} closed — ${money(totals.total)} by ${method}.`, "success");
  if (purgedDemo) {
    audit(`Cleared ${purgedDemo} demo sample checks (first real check closed)`);
    toast("Demo sample sales cleared — reports now show only real checks.");
  }
}

/* ---------- 11. Menu, kitchen, admin & data actions ---------- */
function resetItemForm() {
  $("item-form").reset();
  $("item-id").value = "";
  $("available").checked = true;
  $("stock").value = 20;
  $("station").value = CATEGORY_STATION[$("category").value] || "Grill";
  $("form-title").textContent = "Add menu item";
  $("save-btn").textContent = "Add item";
  $("cancel-btn").hidden = true;
}
function editItem(id) {
  const item = state.items.find((i) => String(i.id) === String(id));
  if (!item) return;
  setView("menu");
  $("item-id").value = item.id;
  $("name").value = item.name;
  $("category").value = item.category;
  $("station").value = item.station;
  $("price").value = item.price;
  $("sku").value = item.sku;
  $("stock").value = item.stock;
  $("modifiers").value = item.modifiers;
  $("available").checked = item.available;
  $("favorite").checked = item.favorite;
  $("form-title").textContent = `Edit: ${item.name}`;
  $("save-btn").textContent = "Save changes";
  $("cancel-btn").hidden = false;
  $("name").focus();
}
function submitItemForm(event) {
  event.preventDefault();
  if (!requireManager("edit the menu")) return;
  const id = $("item-id").value;
  const data = {
    name: $("name").value.trim(),
    category: $("category").value,
    station: $("station").value,
    price: round2(Number($("price").value)),
    sku: $("sku").value.trim().toUpperCase(),
    stock: Math.max(0, Math.trunc(Number($("stock").value) || 0)),
    modifiers: $("modifiers").value.trim(),
    available: $("available").checked,
    favorite: $("favorite").checked,
  };
  const formError = (fieldId, message) => {
    ["name", "price", "sku"].forEach((id) =>
      $(id).toggleAttribute("aria-invalid", id === fieldId));
    $("menu-form-hint").textContent = message;
    toast(message, "error");
    $(fieldId).focus();
  };
  if (!data.name) { formError("name", "Item name is required."); return; }
  if (!Number.isFinite(data.price) || data.price < 0) {
    formError("price", "Enter a valid price (0 or more)."); return;
  }
  const skuClash = data.sku && state.items.some((i) =>
    i.sku === data.sku && String(i.id) !== String(id));
  if (skuClash) { formError("sku", `SKU ${data.sku} is already used by another item.`); return; }
  ["name", "price", "sku"].forEach((id) => $(id).removeAttribute("aria-invalid"));

  if (id) {
    const before = state.items.find((i) => String(i.id) === String(id));
    if (before && before.price !== data.price) {
      audit(`Price change: ${data.name} ${money(before.price)} → ${money(data.price)}`);
    }
    state.items = state.items.map((i) => (String(i.id) === String(id) ? { ...i, ...data } : i));
    toast(`${data.name} updated.`, "success");
  } else {
    state.items.push({ id: uid(), ...data });
    audit(`Added menu item ${data.name} (${money(data.price)})`);
    toast(`${data.name} added to the menu.`, "success");
  }
  persist.items();
  resetItemForm();
  render();
}

function downloadCSV(filename, rows) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCSV(rows)], { type: "text/csv" }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
function exportMenu() {
  downloadCSV("pos-menu.csv", [
    ["Name", "Category", "Price", "SKU", "Available", "Modifiers", "Station", "Stock", "Favorite"],
    ...state.items.map((i) => [i.name, i.category, i.price.toFixed(2), i.sku,
      i.available ? "Yes" : "No", i.modifiers, i.station, i.stock, i.favorite ? "Yes" : "No"]),
  ]);
  toast(`Exported ${state.items.length} menu items to CSV.`, "success");
}
function exportSales() {
  downloadCSV("pos-sales.csv", [
    ["Closed At", "Table", "Server", "Outlet", "Subtotal", "Discount", "Tax", "Tip", "Total", "Payment", "Items"],
    ...state.sales.map((s) => [s.at, s.table ?? "", s.server || "", OUTLETS[s.outlet]?.label || s.outlet || "",
      s.subtotal ?? "", s.discount ?? "", s.tax ?? "", s.tip ?? "", s.total.toFixed(2),
      s.payment?.method || "", (s.lines || []).map((l) => `${l.qty}× ${l.name}`).join("; ")]),
  ]);
  toast(`Exported ${state.sales.length} closed checks to CSV.`, "success");
}
function exportReorder() {
  const rows = state.items.filter((i) => i.stock <= state.settings.lowStock)
    .sort((a, b) => a.stock - b.stock)
    .map((i) => [i.name, i.sku, i.category, i.station, i.stock,
      Math.max(1, state.settings.lowStock * 3 - i.stock)]);
  if (!rows.length) { toast("Nothing to reorder — inventory is healthy."); return; }
  downloadCSV("pos-reorder.csv", [["Item", "SKU", "Category", "Station", "Stock On Hand", "Suggested Order"], ...rows]);
  toast(`Reorder list exported (${rows.length} items).`, "success");
}
async function importMenu(file) {
  if (!requireManager("import a menu")) return;
  const rows = parseCSV(await file.text());
  if (rows.length < 2) { toast("That CSV has no data rows.", "error"); return; }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name, fallback) => {
    const idx = header.indexOf(name);
    return idx >= 0 ? idx : fallback;
  };
  const idx = {
    name: col("name", 0), category: col("category", 1), price: col("price", 2),
    sku: col("sku", 3), available: col("available", 4), modifiers: col("modifiers", 5),
    station: col("station", 6), stock: col("stock", 7), favorite: col("favorite", 8),
  };
  const existingSkus = new Set(state.items.map((i) => i.sku).filter(Boolean));
  let added = 0, skipped = 0;
  rows.slice(1).forEach((cells) => {
    const name = (cells[idx.name] || "").trim();
    const price = parseFloat(cells[idx.price]);
    const sku = (cells[idx.sku] || "").trim().toUpperCase();
    if (!name || Number.isNaN(price) || price < 0 || (sku && existingSkus.has(sku))) {
      skipped += 1; return;
    }
    const category = CATEGORIES.includes((cells[idx.category] || "").trim())
      ? cells[idx.category].trim() : "Entrees";
    state.items.push(normalizeItem({
      id: uid(), name, category, price, sku,
      available: (cells[idx.available] || "Yes").trim().toLowerCase() !== "no",
      modifiers: (cells[idx.modifiers] || "").trim(),
      station: (cells[idx.station] || "").trim(),
      stock: parseInt(cells[idx.stock], 10),
      favorite: (cells[idx.favorite] || "").trim().toLowerCase() === "yes",
    }));
    if (sku) existingSkus.add(sku);
    added += 1;
  });
  persist.items();
  audit(`Imported ${added} menu items from CSV (${skipped} skipped)`);
  render();
  toast(`Imported ${added} item${added === 1 ? "" : "s"}${skipped ? `, skipped ${skipped} (duplicate SKU or invalid row)` : ""}.`,
    added ? "success" : "error");
}

/* ----- Backup / restore (Admin > Data) -----
   Export matches the CSV exports (no role gate); import is
   Manager-gated like menu CSV import, since it can replace all data. */
function currentBackupData() {
  return {
    items: state.items, sales: state.sales, audit: state.audit,
    checks: state.checks, kitchen: state.kitchen, settings: state.settings,
    zreports: state.zreports, demoSeeded: store.read(KEYS.demoSeeded, null),
  };
}
function backupFilename(prefix) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${prefix}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}
function downloadJSON(filename, value) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
function exportBackup({ preImport = false } = {}) {
  downloadJSON(
    backupFilename(preImport ? "pos-menu-manager-pre-import-backup" : "pos-menu-manager-backup"),
    buildBackup(currentBackupData()));
  if (!preImport) {
    toast(`Backup downloaded (${state.items.length} items, ${state.sales.length} closed checks).`, "success");
  }
}
function applyBackup(data, mode) {
  const next = mode === "merge" ? mergeBackupData(currentBackupData(), data) : data;
  state.items = next.items;
  state.sales = next.sales;
  state.audit = next.audit;
  state.checks = next.checks.length ? next.checks : [newCheck(1)];
  state.kitchen = next.kitchen;
  state.settings = next.settings;
  state.zreports = next.zreports;
  const active = state.checks.find((c) => String(c.id) === String(state.activeCheckId));
  state.activeCheckId = (active || state.checks[0]).id;
  store.write(KEYS.demoSeeded, next.demoSeeded ?? null);
  persist.items(); persist.sales(); persist.audit(); persist.checks();
  persist.kitchen(); persist.settings(); persist.zreports();
  audit(`Imported backup (${mode}): ${next.items.length} items, `
    + `${next.sales.length} closed checks, ${next.checks.length} open checks`);
}
async function importBackup(file) {
  if (!requireManager("import a backup")) return;
  const parsed = parseBackup(await file.text());
  if (!parsed.ok) {
    openModal("Backup not imported", `
      <p>Nothing was changed. This file can't be restored:</p>
      <ul>${parsed.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`,
    [{ label: "OK", className: "btn-primary", onClick: closeModal }]);
    return;
  }
  const p = parsed.preview;
  const fmtDate = (iso) => (iso
    ? new Date(iso).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" })
    : "—");
  const range = p.salesFrom ? `${fmtDate(p.salesFrom)} – ${fmtDate(p.salesTo)}` : "no closed checks";
  openModal("Import backup?", `
    <p class="muted">Exported ${escapeHtml(p.exportedAt ? new Date(p.exportedAt).toLocaleString() : "unknown date")} ·
      ${p.items} menu items · ${p.sales} closed checks (${escapeHtml(range)}) ·
      ${p.checks} open checks · ${p.kitchen} kitchen tickets · ${p.zreports} Z-reports.</p>
    <p>Currently on this device: ${state.items.length} items ·
      ${state.sales.length} closed checks · ${state.checks.length} open checks.</p>
    <label class="mod-option">
      <input type="radio" name="backup-mode" value="merge" checked>
      <span><strong>Merge</strong> — keep current data, add what is missing
        (items by SKU, checks by ID). Settings stay as they are here.</span>
    </label>
    <label class="mod-option">
      <input type="radio" name="backup-mode" value="replace">
      <span><strong>Replace</strong> — wipe this device's data and restore
        the backup exactly, settings included.</span>
    </label>
    <p class="hint">Either way, a backup of the current data downloads first,
      before anything changes, so you can undo.</p>
  `, [
    { label: "Cancel", onClick: closeModal },
    {
      label: "Import backup", className: "btn-primary",
      onClick: () => {
        const mode = document.querySelector('input[name="backup-mode"]:checked')?.value || "merge";
        exportBackup({ preImport: true }); // safety copy BEFORE touching anything
        closeModal();
        applyBackup(parsed.data, mode);
        render();
        toast(`Backup imported (${mode}): ${state.items.length} items, `
          + `${state.sales.length} closed checks now on this device.`, "success");
      },
    },
  ]);
}

function zReportText() {
  const { start, sales } = zPeriodSales();
  const sum = summarize(sales);
  const pay = Object.entries(sum.payments)
    .map(([m, p]) => `  ${m}: ${p.count} checks, ${money(p.amount)}`).join("\n") || "  (none)";
  const cats = topEntries(sum.byCategory)
    .map(([c, v]) => `  ${c}: ${money(v)}`).join("\n") || "  (none)";
  return [
    "POS MENU MANAGER — Z-REPORT",
    `Period: ${start.toLocaleString()} → ${new Date().toLocaleString()}`,
    "--------------------------------",
    `Checks closed:     ${sum.checks}`,
    `Items sold:        ${sum.itemsSold}`,
    `Gross subtotal:    ${money(sum.subtotal)}`,
    `Discounts & comps: -${money(sum.discount)} (${sum.comps} comps)`,
    `Voided:            ${money(sum.voids)}`,
    `Tax collected:     ${money(sum.tax)}`,
    `Tips:              ${money(sum.tips)}`,
    `NET REVENUE:       ${money(sum.revenue)}`,
    `Average check:     ${money(sum.avgCheck)}`,
    "Payments:", pay,
    "Revenue by category:", cats,
    "--------------------------------",
    "(Sample demo data)",
  ].join("\n");
}

/* ---------- 12. Central action dispatch ---------- */
const ACTIONS = {
  "nav": (el) => setView(el.dataset.view, true),
  "modal-close": () => closeModal(),
  "dismiss-storage-warning": () => { $("storage-warning").hidden = true; },

  "login": () => {
    const pin = $("pin").value.trim();
    const role = PINS[pin];
    $("pin").value = "";
    if (!role) {
      audit("Failed login attempt");
      $("pin").setAttribute("aria-invalid", "true");
      toast("That PIN isn't recognized. Demo PINs are listed in the project README.", "error");
      $("pin").focus();
      return;
    }
    $("pin").removeAttribute("aria-invalid");
    state.role = role;
    audit(`Logged in as ${role}`);
    render();
    toast(`Logged in as ${role}.`, "success");
  },
  "logout": () => {
    audit(`Logged out (${state.role})`);
    state.role = "Guest";
    render();
    toast("Logged out. Browsing as Guest.");
  },
  "toggle-happy": () => {
    if (!requireServe("override happy hour")) return;
    state.happyOverride = state.happyOverride === null ? !happyNow() : null;
    audit(state.happyOverride === null
      ? "Happy hour returned to schedule"
      : `Happy hour manually turned ${state.happyOverride ? "ON" : "OFF"}`);
    render();
    toast(state.happyOverride === null
      ? "Happy hour follows the clock again."
      : `Happy hour ${state.happyOverride ? "ON" : "OFF"} (manual override).`);
  },

  /* Order */
  "order-cat": (el) => { state.orderCat = el.dataset.cat; renderOrder(); },
  "toggle-fav": (el, event) => {
    event.stopPropagation();
    const item = state.items.find((i) => String(i.id) === el.dataset.id);
    if (!item) return;
    item.favorite = !item.favorite;
    persist.items();
    render();
    toast(item.favorite ? `${item.name} pinned to Favorites.` : `${item.name} removed from Favorites.`);
  },
  "add-item": (el) => {
    const item = state.items.find((i) => String(i.id) === el.dataset.id);
    if (!item) return;
    if (!item.available) { toast(`${item.name} is 86'd and can't be ordered.`, "error"); return; }
    openModifierPicker(item);
  },
  "add-combo": (el) => {
    const combo = COMBOS[Number(el.dataset.index)];
    const check = activeCheck();
    addLineToCheck({
      itemId: null, name: combo.name, category: "Combo", station: "Grill",
      unitPrice: priceFor({ price: combo.price, category: "Combo" }, check.outlet, false, state.settings),
      qty: 1, mods: [...combo.parts], note: "", components: [...combo.parts],
    });
    toast(`${combo.name} added to Table ${check.table}.`, "success");
  },
  "switch-check": (el) => { state.activeCheckId = el.dataset.id; render(); },
  "new-check": () => {
    const check = newCheck();
    state.checks.push(check);
    state.activeCheckId = check.id;
    persist.checks();
    render();
    toast(`New check opened for Table ${check.table}.`);
  },
  "line-inc": (el) => {
    const line = activeCheck().lines.find((l) => l.id === el.dataset.id);
    if (line) { line.qty = Math.min(50, line.qty + 1); persist.checks(); render(); }
  },
  "line-dec": (el) => {
    const check = activeCheck();
    const line = check.lines.find((l) => l.id === el.dataset.id);
    if (!line) return;
    if (line.qty <= 1) {
      check.lines = check.lines.filter((l) => l.id !== line.id);
    } else {
      line.qty -= 1;
      if (line.qty < line.sentQty) {
        line.sentQty = line.qty;
        toast(`${line.name} was already fired — tell the kitchen about the change.`, "error");
      }
    }
    persist.checks(); render();
  },
  "line-remove": (el) => {
    const check = activeCheck();
    const line = check.lines.find((l) => l.id === el.dataset.id);
    if (line?.sentQty > 0) toast(`${line.name} was already fired — tell the kitchen.`, "error");
    check.lines = check.lines.filter((l) => l.id !== el.dataset.id);
    persist.checks(); render();
  },
  "send-kitchen": () => sendToKitchen(),
  "pay": () => openPayment(),
  "print-receipt": () => {
    const check = activeCheck();
    if (!check.lines.length) { toast("Nothing to print — the check is empty.", "error"); return; }
    printText(receiptText(check, checkTotals(check), null));
  },
  "void-last": () => {
    if (!requireManager("void items")) return;
    const check = activeCheck();
    const removed = check.lines.pop();
    if (!removed) { toast("Nothing to void — the check is empty."); return; }
    check.voidTotal = round2((check.voidTotal || 0) + removed.unitPrice * removed.qty);
    audit(`Voided ${removed.qty}× ${removed.name} (${money(removed.unitPrice * removed.qty)}) on Table ${check.table}`);
    persist.checks(); render();
    toast(`Voided ${removed.name}.`, "success");
  },
  "comp": () => {
    if (!requireManager("comp checks")) return;
    const check = activeCheck();
    if (!check.lines.length) { toast("Nothing to comp — the check is empty."); return; }
    check.discountPct = 100;
    check.comped = true;
    audit(`Comped Table ${check.table} check (${money(checkTotals(check).subtotal)} subtotal)`);
    persist.checks(); render();
    toast(`Table ${check.table} comped 100%. Tax and tip are $0 on a full comp.`, "success");
  },
  "clear-check": async () => {
    const check = activeCheck();
    if (!check.lines.length) {
      if (state.checks.length > 1) {
        state.checks = state.checks.filter((c) => c.id !== check.id);
        state.activeCheckId = state.checks[0].id;
        persist.checks(); render();
        toast(`Empty Table ${check.table} tab closed.`);
      } else toast("The check is already empty.");
      return;
    }
    const fired = check.lines.some((l) => l.sentQty > 0);
    const ok = await confirmDialog("Clear this check?",
      `Remove all ${check.lines.length} line(s) from Table ${check.table}?`
      + (fired ? " Some items were already fired to the kitchen." : ""), "Clear check");
    if (!ok) return;
    audit(`Cleared Table ${check.table} check (${money(checkTotals(check).total)})`);
    check.lines = [];
    check.discountPct = 0;
    check.comped = false;
    check.voidTotal = 0;
    persist.checks(); render();
    toast(`Table ${check.table} check cleared.`);
  },

  /* Menu */
  "menu-add": (el) => { setView("order"); ACTIONS["add-item"](el); },
  "menu-edit": (el) => editItem(el.dataset.id),
  "cancel-edit": () => resetItemForm(),
  "menu-toggle": (el) => {
    if (!requireServe("86 or restore items")) return;
    const item = state.items.find((i) => String(i.id) === el.dataset.id);
    if (!item) return;
    item.available = !item.available;
    audit(`${item.available ? "Restored" : "86'd"} ${item.name}`);
    persist.items(); render();
    toast(item.available ? `${item.name} is available again.` : `${item.name} is 86'd.`);
  },
  "menu-delete": async (el) => {
    if (!requireManager("delete menu items")) return;
    const item = state.items.find((i) => String(i.id) === el.dataset.id);
    if (!item) return;
    if (!await confirmDialog("Delete menu item?", `Delete ${item.name} (${item.sku || "no SKU"}) from the menu?`, "Delete")) return;
    state.items = state.items.filter((i) => i.id !== item.id);
    audit(`Deleted menu item ${item.name}`);
    persist.items(); render();
    toast(`${item.name} deleted.`);
  },
  "export-menu": () => exportMenu(),
  "export-sales": () => exportSales(),
  "export-reorder": () => exportReorder(),
  "export-backup": () => exportBackup(),
  "reset-menu": async () => {
    if (!requireManager("reset the menu")) return;
    if (!await confirmDialog("Reset sample menu?",
      "Replace the current menu with the 55 sample items? Sales history and open checks are kept.", "Reset menu")) return;
    state.items = sampleItems();
    audit("Reset menu to sample data");
    persist.items(); resetItemForm(); render();
    toast("Sample menu restored (55 items).", "success");
  },
  "clear-demo": () => {
    const cleared = purgeDemoSales("cleared-from-dashboard");
    if (!cleared) { render(); return; }
    audit(`Cleared ${cleared} demo sample checks`);
    render();
    toast(`Demo data cleared (${cleared} sample checks). It will not be re-seeded.`, "success");
  },
  "clear-sales": async () => {
    if (!requireManager("clear sales history")) return;
    if (!await confirmDialog("Clear sales history?",
      `Delete all ${state.sales.length} closed checks and Z-report history? This cannot be undone.`, "Clear history")) return;
    state.sales = [];
    state.zreports = [];
    state.settings.lastZAt = null;
    store.write(KEYS.demoSeeded, { clearedAt: new Date().toISOString(), reason: "clear-sales-history" });
    audit("Cleared sales history");
    persist.sales(); persist.zreports(); persist.settings(); render();
    toast("Sales history cleared.");
  },

  /* Kitchen */
  "kitchen-station": (el) => { state.kitchenStation = el.dataset.station; renderKitchen(); },
  "ticket-advance": (el) => {
    const ticket = state.kitchen.find((t) => t.id === el.dataset.id);
    if (!ticket || !TICKET_FLOW[ticket.status]) return;
    ticket.status = TICKET_FLOW[ticket.status][0];
    ticket.updatedAt = new Date().toISOString();
    persist.kitchen(); render();
    if (ticket.status === "ready") toast(`Table ${ticket.table} ticket is ready to run.`, "success");
    if (ticket.status === "done") toast(`Table ${ticket.table} ticket bumped.`);
  },
  "ticket-recall": (el) => {
    const ticket = state.kitchen.find((t) => t.id === el.dataset.id);
    if (!ticket) return;
    ticket.status = "preparing";
    persist.kitchen(); render();
    toast(`Table ${ticket.table} ticket recalled to preparing.`);
  },

  /* Reports / Admin */
  "report-scope": (el) => { state.reportScope = el.dataset.scope; renderReports(); },
  "print-z": () => printText(zReportText()),
  "close-day": async () => {
    if (!requireManager("run Z-out")) return;
    const { sales } = zPeriodSales();
    const sum = summarize(sales);
    const demoInPeriod = state.sales.some((s) => s.demo);
    if (!await confirmDialog("Close the day (Z-out)?",
      `Archive this period (${sum.checks} checks, ${money(sum.revenue)}) and start a fresh Z period? Real sales records are kept for reporting.`
      + (demoInPeriod ? " Demo sample checks will be removed." : ""),
      "Close day")) return;
    state.zreports.push({
      at: new Date().toISOString(), checks: sum.checks, revenue: sum.revenue,
      tax: sum.tax, tips: sum.tips, discount: sum.discount,
      ...(demoInPeriod ? { demo: true } : {}),
    });
    state.settings.lastZAt = new Date().toISOString();
    audit(`Z-out: ${sum.checks} checks, ${money(sum.revenue)} net revenue`);
    const purgedDemo = purgeDemoSales("z-out");
    if (purgedDemo) audit(`Cleared ${purgedDemo} demo sample checks at Z-out`);
    persist.zreports(); persist.settings(); render();
    toast(purgedDemo
      ? "Day closed. Z-report archived and demo sample sales removed."
      : "Day closed. Z-report archived; a new period has started.", "success");
  },
  "stock-inc": (el) => adjustStock(el.dataset.id, 1),
  "stock-dec": (el) => adjustStock(el.dataset.id, -1),
  "stock-restock": (el) => {
    if (!requireManager("adjust inventory")) return;
    const item = state.items.find((i) => String(i.id) === el.dataset.id);
    if (!item) return;
    item.stock = Math.max(item.stock, state.settings.lowStock * 3);
    if (item.stock > 0 && !item.available) item.available = true;
    audit(`Restocked ${item.name} to ${item.stock}`);
    persist.items(); render();
    toast(`${item.name} restocked to ${item.stock}.`, "success");
  },
};
function adjustStock(id, delta) {
  if (!requireManager("adjust inventory")) return;
  const item = state.items.find((i) => String(i.id) === String(id));
  if (!item) return;
  item.stock = Math.max(0, item.stock + delta);
  if (item.stock === 0 && item.available) {
    item.available = false;
    audit(`Auto-86: ${item.name} is out of stock`);
  }
  if (item.stock > 0 && delta > 0 && !item.available) item.available = true;
  persist.items(); render();
}

/* ---------- 13. Event wiring & init ---------- */
// Footer connectivity note: offline still works (cached shell +
// localStorage data), but nothing syncs between devices.
function renderNetStatus() {
  const el = $("net-status");
  if (!el) return;
  el.textContent = navigator.onLine
    ? "Online · Offline-ready: the app shell is cached after first load; your data stays in this browser."
    : "Offline · Working from the cached shell and this device's saved data. Nothing syncs — use a backup file to move data.";
}
function bindEvents() {
  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const handler = ACTIONS[el.dataset.action];
    if (handler) handler(el, event);
  });
  // Clicking (or Tabbing to) a Menu/Inventory row action makes it
  // that table's single Tab stop, so leaving and returning resumes
  // there; arrow-key moves and focus restores land via focusin too.
  document.addEventListener("focusin", (event) => {
    const btn = event.target.closest?.("[data-roving]");
    if (btn && !btn.disabled) setRovingStop(btn);
  });
  // Keyboard support beyond native button activation (Enter/Space on
  // item cards, tabs and row actions are native): roving-tabindex
  // arrow navigation in the item grid and the Menu/Inventory tables,
  // F toggles favorite on the focused card, and arrow/Home/End
  // navigation between check tabs.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.id === "pin") { ACTIONS.login(); return; }

    const tab = event.target.closest?.('[role="tab"]');
    if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const tabs = [...document.querySelectorAll('#check-tabs [role="tab"]')];
      const i = tabs.indexOf(tab);
      const next = event.key === "Home" ? tabs[0]
        : event.key === "End" ? tabs[tabs.length - 1]
        : tabs[(i + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
      if (next && next !== tab) {
        ACTIONS["switch-check"](next, event); // automatic activation
        document.querySelector(`#check-tabs [data-id="${next.dataset.id}"]`)?.focus();
      }
      return;
    }

    const rovingBtn = event.target.closest?.("[data-roving]");
    if (rovingBtn && event.target === rovingBtn && TABLE_NAV_KEYS.includes(event.key)
      && !event.altKey && !event.metaKey
      && (!event.ctrlKey || event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      const rows = [...rovingBtn.closest("table").tBodies[0].rows]
        .map((tr) => [...tr.querySelectorAll("[data-roving]")]);
      const row = rows.findIndex((r) => r.includes(rovingBtn));
      if (row === -1) return;
      const target = tableNavTarget(
        rows.map((r) => r.map((b) => !b.disabled)),
        row, rows[row].indexOf(rovingBtn), event.key, { ctrlKey: event.ctrlKey });
      if (target) {
        const next = rows[target[0]][target[1]];
        setRovingStop(next);
        next.focus();
      }
      return;
    }

    const card = event.target.closest?.(".item-card");
    if (!card || event.target !== card) return;
    if (event.key.toLowerCase() === "f" && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      const fav = card.closest(".item-card-wrap")?.querySelector(".fav-btn");
      if (fav) ACTIONS["toggle-fav"](fav, event);
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const cards = [...document.querySelectorAll("#order-grid .item-card")];
    const i = cards.indexOf(card);
    // Column count from layout: cards sharing the first card's offsetTop.
    const cols = Math.max(1, cards.filter((c) => c.offsetTop === cards[0].offsetTop).length);
    const target = event.key === "Home" ? 0
      : event.key === "End" ? cards.length - 1
      : i + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1
        : event.key === "ArrowDown" ? cols : -cols);
    const next = cards[Math.min(cards.length - 1, Math.max(0, target))];
    if (next) {
      cards.forEach((c) => { c.tabIndex = c === next ? 0 : -1; });
      next.focus();
    }
  });

  $("order-search").addEventListener("input", (e) => {
    state.orderQuery = e.target.value;
    renderOrder();
    $("order-search").focus();
  });
  $("search").addEventListener("input", (e) => { state.menuQuery = e.target.value; renderMenu(); });
  $("filter-category").addEventListener("change", (e) => { state.menuCat = e.target.value; renderMenu(); });
  $("category").addEventListener("change", (e) => {
    if (!$("item-id").value) $("station").value = CATEGORY_STATION[e.target.value] || "Grill";
  });
  $("item-form").addEventListener("submit", submitItemForm);
  $("import").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) importMenu(file);
    e.target.value = "";
  });
  $("import-backup").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) importBackup(file);
    e.target.value = "";
  });

  // Active-check meta + adjustments
  const checkField = (id, apply) => {
    $(id).addEventListener("input", (e) => {
      apply(activeCheck(), e.target.value);
      persist.checks();
      renderTopbar();
      renderCheckPanel();
    });
    $(id).addEventListener("blur", () => renderCheckPanel());
  };
  checkField("table-num", (c, v) => { c.table = clamp(Math.trunc(Number(v) || 1), 1, 999); });
  checkField("server-name", (c, v) => { c.server = v; });
  checkField("guest-count", (c, v) => { c.guests = clamp(Math.trunc(Number(v) || 1), 1, 50); });
  checkField("discount", (c, v) => {
    c.discountPct = clamp(Number(v) || 0, 0, 100);
    if (c.discountPct < 100) c.comped = false;
  });
  checkField("split", (c, v) => { c.split = clamp(Math.trunc(Number(v) || 1), 1, 20); });
  $("tip").addEventListener("change", (e) => {
    activeCheck().tipPct = clamp(Number(e.target.value) || 0, 0, 100);
    persist.checks(); renderCheckPanel();
  });
  $("outlet").addEventListener("change", (e) => {
    activeCheck().outlet = e.target.value;
    persist.checks(); render();
    toast(`Table ${activeCheck().table} is now on ${OUTLETS[e.target.value].label} pricing. Items already on the check keep their price.`);
  });

  $("settings-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!requireManager("change settings")) return;
    state.settings = {
      ...state.settings,
      taxRate: clamp(Number($("set-tax").value), 0, 25),
      lowStock: clamp(Math.trunc(Number($("set-lowstock").value) || 0), 0, 100),
      happyStart: clamp(Math.trunc(Number($("set-happy-start").value)), 0, 23),
      happyEnd: clamp(Math.trunc(Number($("set-happy-end").value)), 0, 23),
      happyDiscount: clamp(Number($("set-happy-discount").value) || 0, 0, 90),
    };
    audit(`Settings updated (tax ${state.settings.taxRate}%, happy hour ${hourLabel(state.settings.happyStart)}–${hourLabel(state.settings.happyEnd)} −${state.settings.happyDiscount}%)`);
    persist.settings(); render();
    toast("Settings saved.", "success");
  });

  window.addEventListener("online", renderNetStatus);
  window.addEventListener("offline", renderNetStatus);

  // Clock, happy-hour boundary, kitchen timers
  let lastHappy = happyNow();
  setInterval(() => {
    renderTopbar();
    const nowHappy = happyNow();
    const modalOpen = $("modal").open;
    if (!modalOpen && (nowHappy !== lastHappy || state.view === "kitchen")) render();
    lastHappy = nowHappy;
  }, 30000);
}

function init() {
  const hourOptions = Array.from({ length: 24 }, (_, h) =>
    `<option value="${h}">${hourLabel(h)}</option>`).join("");
  $("set-happy-start").innerHTML = hourOptions;
  $("set-happy-end").innerHTML = hourOptions;
  bindEvents();
  renderNetStatus();
  seedDemoSalesIfNeeded();
  persist.checks();
  setView("dashboard");
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}
// Exposed for the Node sanity tests; harmless in the browser.
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SAMPLE, DEFAULT_SETTINGS, round2, clamp, money, escapeHtml,
    store, isRecord, asArray, normalizeSettings,
    normalizeItem, normalizeSale, normalizeAudit, normalizeCheck, normalizeTicket,
    isHappyHour, priceFor, parseModifiers, computeTotals, summarize, reportingMetrics,
    parseCSV, toCSV, buildDemoSales, TABLE_NAV_KEYS, tableNavTarget, resolveRovingStop,
    buildBackup, parseBackup, mergeBackupData, normalizeBackupData, BACKUP_SCHEMA_VERSION,
  };
}
