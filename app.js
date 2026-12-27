const SAMPLE = [
  { id: 1, name: "Cheeseburger", category: "Entrees", price: 14.99, sku: "ENT-001", available: true },
  { id: 2, name: "Chicken Wings", category: "Appetizers", price: 12.49, sku: "APP-001", available: true },
  { id: 3, name: "French Fries", category: "Sides", price: 5.99, sku: "SID-001", available: true },
  { id: 4, name: "Iced Tea", category: "Drinks", price: 3.49, sku: "DRK-001", available: true },
  { id: 5, name: "Cheesecake", category: "Desserts", price: 7.99, sku: "DES-001", available: false },
  // 50 additional casino-cafe style sample items.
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

const KEY = "pos-menu-items-v3";
const DEFAULT_MODIFIERS = {
  Entrees: "Add cheese +1.50, No onions, Extra sauce +0.75",
  Breakfast: "Eggs scrambled, Eggs over easy, Extra bacon +3.00",
  Appetizers: "Extra ranch +0.50, Spicy",
  Sides: "Extra crispy, No salt",
  Drinks: "No ice, Extra ice, Refill",
  Desserts: "Add ice cream +2.50, Warm it up",
};
let items = load().map(i => ({ modifiers: DEFAULT_MODIFIERS[i.category] || "", ...i }));

const $ = (id) => document.getElementById(id);
const form = $("item-form");

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) && saved.length ? saved : [...SAMPLE];
  } catch {
    return [...SAMPLE];
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(items));
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

function render() {
  const q = $("search").value.trim().toLowerCase();
  const cat = $("filter-category").value;
  const visible = items.filter((item) => {
    const matchesSearch = !q || [item.name, item.category, item.sku].join(" ").toLowerCase().includes(q);
    const matchesCat = !cat || item.category === cat;
    return matchesSearch && matchesCat;
  });

  $("items-body").innerHTML = visible.map((item) => `
    <tr>
      <td>${escapeHtml(item.name)}${item.modifiers ? `<div class="mods">${escapeHtml(item.modifiers)}</div>` : ""}</td>
      <td>${escapeHtml(item.category)}</td>
      <td>${money(item.price)}</td>
      <td>${escapeHtml(item.sku || "-")}</td>
      <td><span class="badge ${item.available ? "on" : "off"}">${item.available ? "Available" : "86'd"}</span></td>
      <td>
        <button class="small secondary" onclick="editItem(${item.id})">Edit</button>
        <button class="small secondary" onclick="toggleItem(${item.id})">${item.available ? "86" : "Restore"}</button>
        <button class="small secondary" onclick="deleteItem(${item.id})">Delete</button>
      </td>
    </tr>`).join("");

  $("empty").hidden = visible.length > 0;
  $("count").textContent = `(${visible.length} of ${items.length})`;
  const avg = items.length ? items.reduce((sum, i) => sum + Number(i.price), 0) / items.length : 0;
  $("summary").textContent = `${items.filter(i => i.available).length} available • Average price ${money(avg)}`;
  renderDashboard(avg);
}

function renderDashboard(avg) {
  const available = items.filter(i => i.available).length;
  const cats = {};
  items.forEach(i => { cats[i.category] = (cats[i.category] || 0) + 1; });
  const topCat = Object.entries(cats).sort((a,b) => b[1]-a[1])[0];
  const stats = [
    ["Total Items", items.length],
    ["Available", available],
    ["86'd", items.length - available],
    ["Average Price", money(avg)],
    ["Categories", Object.keys(cats).length],
    ["Largest Category", topCat ? `${topCat[0]} (${topCat[1]})` : "-"],
  ];
  $("stats").innerHTML = stats.map(([label, value]) =>
    `<div class="stat"><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`).join("");
  const max = Math.max(1, ...Object.values(cats));
  $("chart").innerHTML = Object.entries(cats).sort((a,b) => b[1]-a[1]).map(([cat, n]) =>
    `<div class="bar-row"><span class="bar-label">${escapeHtml(cat)}</span><span class="bar-track"><span class="bar" style="width:${Math.round(n/max*100)}%"></span></span><span class="bar-count">${n}</span></div>`).join("");
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = $("item-id").value;
  const data = {
    name: $("name").value.trim(),
    category: $("category").value,
    price: Number($("price").value),
    sku: $("sku").value.trim().toUpperCase(),
    available: $("available").checked,
    modifiers: $("modifiers").value.trim(),
  };
  if (!data.name || Number.isNaN(data.price)) return;

  if (id) {
    items = items.map((item) => item.id === Number(id) ? { ...item, ...data } : item);
  } else {
    items.push({ id: Date.now(), ...data });
  }
  save();
  resetForm();
  render();
});

function resetForm() {
  form.reset();
  $("item-id").value = "";
  $("available").checked = true;
  $("form-title").textContent = "Add Menu Item";
  $("save-btn").textContent = "Add Item";
  $("cancel-btn").hidden = true;
}

window.editItem = function (id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  $("item-id").value = item.id;
  $("name").value = item.name;
  $("category").value = item.category;
  $("price").value = item.price;
  $("sku").value = item.sku || "";
  $("available").checked = item.available;
  $("modifiers").value = item.modifiers || "";
  $("form-title").textContent = `Edit: ${item.name}`;
  $("save-btn").textContent = "Save Changes";
  $("cancel-btn").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.toggleItem = function (id) {
  items = items.map((i) => i.id === id ? { ...i, available: !i.available } : i);
  save();
  render();
};

window.deleteItem = function (id) {
  const item = items.find((i) => i.id === id);
  if (!confirm(`Delete ${item?.name || "this item"}?`)) return;
  items = items.filter((i) => i.id !== id);
  save();
  render();
};

$("cancel-btn").addEventListener("click", resetForm);
$("search").addEventListener("input", render);
$("filter-category").addEventListener("change", render);

$("reset-btn").addEventListener("click", () => {
  if (!confirm("Reset to the sample menu?")) return;
  items = SAMPLE.map(i => ({ modifiers: DEFAULT_MODIFIERS[i.category] || "", ...i }));
  save();
  resetForm();
  render();
});

$("export-btn").addEventListener("click", () => {
  const rows = [["Name", "Category", "Price", "SKU", "Available", "Modifiers"],
    ...items.map((i) => [i.name, i.category, Number(i.price).toFixed(2), i.sku || "", i.available ? "Yes" : "No", i.modifiers || ""])];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = "pos-menu.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

render();
