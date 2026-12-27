# POS Menu Manager

A small web app for managing restaurant POS / digital menu items: add, edit, search, mark items as 86'd, and export the menu to CSV.

Built to reflect real POS menu programming work — configuring items, categories, prices, and SKUs/PLUs, then testing changes before they go live.

## Features

- Add and edit menu items (name, category, price, SKU/PLU)
- Mark items available or 86'd, and restore them
- Search by name, category, or SKU
- Filter by category
- Export the full menu to CSV (opens in Excel)
- Saves automatically in the browser with `localStorage`
- Sample menu included, with a one-click reset

## How to run

No install needed. Open `index.html` in any browser.

Or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tech

- HTML, CSS, vanilla JavaScript
- No frameworks, no build step

## What I practiced

- CRUD operations and form validation
- Filtering/searching data
- Working with CSV export for Excel/reporting workflows
- Keeping menu data accurate — the same attention to detail POS programming requires

## Roadmap

- [ ] Import menu items from CSV
- [ ] Price-change history / audit log
- [ ] Category management
- [ ] Print-friendly menu view

## Author

Binyam Dirar — technology support / operations, POS and digital menu systems experience (Boyd Gaming).
