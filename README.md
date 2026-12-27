# POS Menu Manager

A complete point-of-sale demo for a casino café: menu programming, order
taking with multiple open checks, a kitchen display queue, inventory,
sales analytics, and an end-of-day Z-report — in one static site with
no frameworks and no build step.

> **Sample data:** the 55 menu items are illustrative casino-café style
> samples created for this demo. They are **not** Boyd Gaming's (or any
> property's) actual menu or prices.

Built to reflect real POS work — programming items, categories, prices,
SKUs/PLUs and modifiers, then running service on top of that menu:
firing tickets to stations, 86'ing items, comping and voiding checks,
and closing the day.

## Demo PINs

| PIN    | Role    | Can do                                                                 |
|--------|---------|------------------------------------------------------------------------|
| `1234` | Server  | Send to kitchen, take payment, 86/restore items, override happy hour   |
| `9999` | Manager | Everything, plus menu edits, settings, voids, comps, import, Z-out     |

Guests (no login) can browse the menu and build a check; payment and
kitchen firing ask for a login. The PIN values live only in this
README — the app UI itself never prints them.

> **Demo only — not security:** these PINs are hardcoded in `app.js`
> for demonstration. Anyone who can view the source can see them, and
> the roles only gate buttons in your own browser; they are not
> authentication and protect nothing. Never reuse a real PIN here.

## Views

- **Dashboard** — revenue today, average check, open checks, tips, 86'd
  and low-stock alerts, revenue-by-category, hourly and last-7-days
  charts, top movers, menu health, recent closed checks.
- **Order** — searchable item grid with category chips and ★ favorites
  (quick keys), combo meals, and a guest-check panel. Multiple checks
  stay open as table tabs; each has its own table #, server, guest
  count, outlet, tip, discount and split. Items open a modifier picker
  with quantity and a kitchen note. Payment supports card or cash with
  change calculation, and prints a receipt.
- **Menu** — add/edit items (name, category, station, price, SKU/PLU,
  stock, modifiers with +$ pricing, availability, favorite), search and
  filter, 86/restore, delete, CSV export, one-click sample reset.
  Duplicate SKUs are rejected; price changes hit the audit log.
- **Kitchen** — live ticket queue fired from checks, filterable by
  station (Grill / Fryer / Bar / Pantry), with elapsed timers, late
  highlighting, and New → Preparing → Ready → Bump flow (plus recall).
  Only un-fired items are sent, so adding to a seated table fires just
  the new items.
- **Reports** — today / all-time analytics: revenue, average check,
  items per check, tax, tips, discounts, comps and voids, revenue by
  category, hourly sales, top movers, payment mix — plus rates computed
  from stored check fields (recorded manager-void rate, comp rate,
  discount and tip rates, modifier attach, party size / revenue per
  guest, split rate) and outlet / station / server mix, each labelled
  with its basis. Station prep times are not shown: tickets don't store
  per-status timestamps, so they can't be computed honestly yet. Also a
  printable end-of-day **Z-report** and manager Z-out that archives the
  period.
- **Admin** — settings (tax rate, happy-hour window and discount,
  low-stock threshold), inventory with restock controls and a reorder
  list export, menu CSV import/export, sales CSV export, full JSON
  backup export/import, and the audit log.

## Pricing rules

- Tax defaults to **8.375%**, applied to the discounted subtotal
  (configurable in Admin). Tip is calculated on the same base.
- **Happy hour** runs 4–6 PM by default (configurable), −25% on Drinks
  and Appetizers, with a manual override in the top bar.
- **Outlets** price per check: Café ×1.00, Steakhouse ×1.15, Bar ×0.90.
  Items already on a check keep the price they were added at.
- Stock decrements when a check closes (combos decrement their
  components); hitting zero auto-86's the item.

## Data & persistence

Everything is stored in the browser's `localStorage` — no server, no
accounts. Menu, sales and audit data saved by earlier versions of this
app are migrated in place (same storage keys, richer records); open
checks, kitchen tickets, settings and Z-reports persist across reloads.
CSV import understands quoted fields (commas inside modifiers work),
maps columns by header name, and skips duplicate SKUs.

**Backup / restore:** Admin → Data → *Export backup JSON* downloads one
file (`pos-menu-manager-backup-YYYY-MM-DD.json`) holding the whole
install — menu, sales, audit log, open checks, kitchen tickets,
settings, Z-reports and the demo-seeded flag — in a versioned envelope
(`{app, schemaVersion, exportedAt, data}`). *Import backup JSON*
(Manager only) validates the file (wrong app or a newer schema version
is rejected with nothing changed), shows a preview with counts and the
sales date range, and offers **merge** (keep current data, add what is
missing — items dedupe by SKU, sales/checks/tickets by ID, settings
stay local) or **replace** (restore exactly, settings included).
Either way a safety backup of the current data
(`pos-menu-manager-pre-import-backup-YYYY-MM-DD.json`) downloads before
anything changes. Imported records run through the same normalizers as
storage load, so legacy-shaped backups are repaired, not rejected.
Demo PINs are constants in code and are never stored, so they are never
in a backup. This file is also how data moves between devices: there
is no server, account, or sync.

Corrupted or hand-edited storage values (wrong types, non-arrays,
non-object entries) fall back to defaults instead of blanking the app.
If a save fails because storage is full or blocked (e.g. private
browsing), a persistent warning banner appears — dismissible, but it
returns on the next failed save — prompting a menu/sales CSV export,
since unsaved changes live only in memory for that session.

**Demo sales:** on first load, if there is no sales history at all, the
app seeds a clearly-labeled week of sample closed checks (marked
"Demo data" on the Dashboard and `demo: true` on each record) so the
KPIs and charts have something to show. It never seeds into an install
that already has sales. The sample checks clear themselves when you
close your first real check, and can also be removed with the
Dashboard's "Clear demo data" button, a Z-out, or Admin's "Clear sales
history" — after any of those, a flag (`pos-demo-seeded-v1`) stops the
demo data from ever re-seeding. (To see the first-run demo again,
clear that key and `pos-sales` in your browser's local storage.)

## How to run

No install needed. Open `index.html` in any browser, or serve it:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Deployed as a static site on GitHub Pages.

## Offline / install (PWA)

The site is an installable PWA (`manifest.webmanifest` + `sw.js`, with
relative `start_url`/`scope` so it works under the GitHub Pages project
subpath). After the first load, a service worker caches the app shell —
HTML, CSS, JS, manifest and icons — stale-while-revalidate, so the app
opens and runs with no network, and shell updates apply on the next
load. The footer shows whether you are online or working offline.

**Offline means shell only.** There is no server, account, sync, or
multi-device access: menu, sales, checks and settings live in that one
browser's `localStorage` on that one device, online or off. Clearing
site data removes both the cached shell and the data — export a backup
JSON first (Admin → Data). That backup file is the way to move or
restore data between devices. The icon is SVG-only, so a few browsers
may not offer an install prompt even though offline use works — adding
it to the home screen manually still works where supported. The demo PINs above are still just demo
gates in your own browser, installed or not.

## Tests

The pure logic (pricing, happy hour, outlets, CSV, legacy-record
migration, analytics, backup/restore, corrupted-storage guards) is covered by
zero-dependency unit tests using Node's built-in test runner:

```bash
node --check app.js   # syntax check
node --test           # runs tests/app.test.js
```

GitHub Actions (`.github/workflows/ci.yml`) runs both on every push
and pull request with Node 20.

## Tech

- HTML, CSS (custom-property design system, responsive app shell),
  vanilla JavaScript — no frameworks, no build step, no dependencies
- Single delegated event handler (no inline `onclick`), one renderer
  per view, pure pricing/analytics/CSV modules that are unit-testable
  in Node (`module.exports` guard at the end of `app.js`)
- Inline SVG icon set; printable receipt and Z-report via print CSS
- Installable PWA: web app manifest + service worker precaching the
  shell for offline use (data itself stays in `localStorage`)
- Accessible labels, visible focus states, skip links, 44px touch
  targets, and a keyboard-operable order flow: arrow keys move through
  the item grid (Enter adds, `F` toggles favorite), check tabs support
  arrow/Home/End keys, the Menu and Inventory tables are a single Tab
  stop each with roving-tabindex row actions (arrows, Home/End,
  Page Up/Down), modals trap focus and restore it on close, and
  focus is preserved across re-renders. Responsive from 320px phones to
  desktop; `prefers-reduced-motion` and forced-colors are respected

## Author

Binyam Dirar — technology support / operations, POS and digital menu
systems experience (Boyd Gaming).

## License

There is no `LICENSE` file in this repository and no license is
granted. All rights are reserved by the author; please ask before
reusing the code.
