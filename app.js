const SAMPLE = [
  { id: 1, name: "Cheeseburger", category: "Entrees", price: 14.99, sku: "ENT-001", available: true },
  { id: 2, name: "Chicken Wings", category: "Appetizers", price: 12.49, sku: "APP-001", available: true },
  { id: 3, name: "French Fries", category: "Sides", price: 5.99, sku: "SID-001", available: true },
  { id: 4, name: "Iced Tea", category: "Drinks", price: 3.49, sku: "DRK-001", available: true },
  { id: 5, name: "Cheesecake", category: "Desserts", price: 7.99, sku: "DES-001", available: false },
];

const KEY = "pos-menu-items";
let items = load();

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
      <td>${escapeHtml(item.name)}</td>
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
  items = [...SAMPLE];
  save();
  resetForm();
  render();
});

$("export-btn").addEventListener("click", () => {
  const rows = [["Name", "Category", "Price", "SKU", "Available"],
    ...items.map((i) => [i.name, i.category, Number(i.price).toFixed(2), i.sku || "", i.available ? "Yes" : "No"])];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = "pos-menu.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

render();
