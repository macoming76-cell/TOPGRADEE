// ================== AUTH ==================
function togglePassword(fieldId, btn) {
  const input = document.getElementById(fieldId);
  const isPass = input.type === "password";
  input.type = isPass ? "text" : "password";
  btn.textContent = isPass ? "🙈" : "👁";
}

function signup(event) {
  event.preventDefault();
  const u = document.getElementById("signupUsername").value.trim();
  const p = document.getElementById("signupPassword").value;
  const c = document.getElementById("signupConfirm").value;

  if (p !== c) return alert("⚠️ Passwords do not match!");
  if (localStorage.getItem("user_" + u)) return alert("⚠️ Username already exists!");

  localStorage.setItem("user_" + u, p);
  alert("✅ Account created! Please login.");
  location.href = "login.html";
}

function login(event) {
  event.preventDefault();
  const u = document.getElementById("loginUsername").value.trim();
  const p = document.getElementById("loginPassword").value;
  const saved = localStorage.getItem("user_" + u);

  if (!saved || saved !== p) return alert("❌ Invalid username or password.");

  localStorage.setItem("loggedInUser", u);
  alert("👋 Welcome back, " + u + "!");
  location.href = "index.html";
}

function checkLogin() {
  const u = localStorage.getItem("loggedInUser");
  if (!u) {
    alert("⚠️ Please login first.");
    location.href = "login.html";
  } else if (document.getElementById("welcomeUser")) {
    document.getElementById("welcomeUser").textContent = "👋 Welcome, " + u;
  }
}

function logout() {
  localStorage.removeItem("loggedInUser");
  alert("👋 You have logged out.");
  location.href = "login.html";
}

// ================== HELPERS ==================
const toInt = v => isNaN(parseInt(v)) ? 0 : parseInt(v);
const get = id => document.getElementById(id);

let currentCategory = localStorage.getItem("currentCategory") || "Perfumes";
let currentSheet = parseInt(localStorage.getItem("currentSheet_" + currentCategory) || "1");

const sheetKey       = () => `inventoryData_${currentCategory}_sheet${currentSheet}`;
const maxSheetKey    = () => `maxSheet_${currentCategory}`;
const currentSheetKey= () => `currentSheet_${currentCategory}`;

// ================== CATEGORY & SHEETS ==================
function switchCategory(cat) {
  currentCategory = cat;
  localStorage.setItem("currentCategory", cat);
  currentSheet = parseInt(localStorage.getItem(currentSheetKey()) || "1");
  loadSavedRows();
}

function newSheet() {
  let maxSheet = toInt(localStorage.getItem(maxSheetKey()) || "1") + 1;
  currentSheet = maxSheet;
  localStorage.setItem(currentSheetKey(), maxSheet);
  localStorage.setItem(maxSheetKey(), maxSheet);
  loadSavedRows();
  alert(`🆕 New sheet created for ${currentCategory} (Sheet ${currentSheet})`);
}

function switchSheet(n) {
  currentSheet = parseInt(n);
  localStorage.setItem(currentSheetKey(), n);
  loadSavedRows();
}

function updateSheetDropdown() {
  const select = get("sheetSelect");
  if (!select) return;
  select.innerHTML = "";
  const maxSheet = toInt(localStorage.getItem(maxSheetKey()) || "1");
  for (let i = 1; i <= maxSheet; i++) {
    select.innerHTML += `<option value="${i}" ${i===currentSheet?"selected":""}>Sheet ${i}</option>`;
  }
}

// ================== ROW CALCULATIONS ==================
function onStockInInput(row) {
  row.dataset.baseStock = toInt(row.cells[2].querySelector("input").value);
  row.dataset.baseStockSet = "1";
  onQuantityInput(row);
}

function onQuantityInput(row) {
  if (!row.dataset.baseStockSet) {
    row.dataset.baseStock = toInt(row.cells[2].querySelector("input").value);
    row.dataset.baseStockSet = "1";
  }
  const base = toInt(row.dataset.baseStock);
  const qty  = toInt(row.cells[5].querySelector("input").value);
  row.cells[2].querySelector("input").value = Math.max(0, base - qty);
}

function recalcBalance(row) {
  const d = toInt(row.cells[9].querySelector("input").value);
  const s = toInt(row.cells[10].querySelector("input").value);
  row.cells[7].textContent = d + s;
}

function wireRow(row) {
  row.cells[2].querySelector("input").addEventListener("input", () => onStockInInput(row));
  row.cells[5].querySelector("input").addEventListener("input", () => onQuantityInput(row));
  row.cells[9].querySelector("input").addEventListener("input", () => recalcBalance(row));
  row.cells[10].querySelector("input").addEventListener("input", () => recalcBalance(row));

  row.addEventListener("click", () => {
    const tbody = get("inventoryTable").querySelector("tbody");
    [...tbody.rows].forEach(r => r.classList.remove("selected"));
    row.classList.add("selected");
  });
}

// ================== ROW ACTIONS ==================

// Save row (update or insert without duplicates)
function saveRow(btn) {
  const row = btn.closest("tr");
  const rowIndex = row.rowIndex - 1; // tbody index

  const data = [];
  for (let i = 0; i < 11; i++) {
    if (i === 7) {
      data.push(row.cells[7].textContent);
    } else {
      const input = row.cells[i].querySelector("input");
      data.push(input ? input.value : "");
    }
  }

  let saved = JSON.parse(localStorage.getItem(sheetKey()) || "[]");

  if (saved[rowIndex]) {
    saved[rowIndex] = data; // update row
  } else {
    saved.push(data); // add new row
  }

  localStorage.setItem(sheetKey(), JSON.stringify(saved));
  alert("✅ Row saved successfully!");
}

// Add new row
function addRow(prefill = []) {
  const tbody = get("inventoryTable").querySelector("tbody");
  if (tbody.rows.length >= 50) return alert("⚠️ Limit reached (50 rows). Please create a new sheet.");
  const row = tbody.insertRow();

  for (let i = 0; i < 12; i++) {
    const cell = row.insertCell(i);
    if (i === 7) { cell.textContent = prefill[7] || "0"; continue; }
    if (i === 11) {
      cell.classList.add("actions");
      cell.innerHTML = `
        <button class="green" style="margin-right:6px;" onclick="saveRow(this)">Save</button>
        <button class="orange" style="margin-right:6px;" onclick="editRow(this)">Edit</button>
        <button class="red" onclick="deleteThisRow(this)">X</button>`;
      continue;
    }
    const input = document.createElement("input");
    input.type = [0,3,8].includes(i) ? "date" : ([2,5,9,10].includes(i) ? "number" : "text");
    if (input.type === "number") input.min = "0";
    input.style.width = "100%"; input.style.textAlign = "center";
    if (prefill[i]) input.value = prefill[i];
    cell.appendChild(input);
  }
  wireRow(row);
}

// Edit row (load saved values back into inputs)
function editRow(btn) {
  const row = btn.closest("tr");
  const rowIndex = row.rowIndex - 1;

  let saved = JSON.parse(localStorage.getItem(sheetKey()) || "[]");
  if (!saved[rowIndex]) return;

  const data = saved[rowIndex];

  for (let i = 0; i < 11; i++) {
    if (i === 7) {
      row.cells[7].textContent = data[7];
    } else {
      const input = row.cells[i].querySelector("input");
      if (input) input.value = data[i];
    }
  }
}

// Delete row
function deleteThisRow(btn) {
  const rowIndex = btn.closest("tr").rowIndex - 1;
  let saved = JSON.parse(localStorage.getItem(sheetKey()) || "[]");
  saved.splice(rowIndex, 1);
  localStorage.setItem(sheetKey(), JSON.stringify(saved));
  loadSavedRows();
}

// ================== LOAD & DASHBOARD ==================
function loadSavedRows() {
  if (get("categorySelect")) get("categorySelect").value = currentCategory;
  if (get("sheetLabel")) get("sheetLabel").textContent = `📄 ${currentCategory} - Sheet ${currentSheet}`;
  const saved = JSON.parse(localStorage.getItem(sheetKey()) || "[]");
  const tbody = get("inventoryTable").querySelector("tbody");
  tbody.innerHTML = "";
  (saved.length ? saved : [[]]).forEach(r => addRow(r));
  updateSheetDropdown();
}

function goToDashboard() { location.href = "dashboard.html"; }

// ================== INIT ==================
window.onload = () => {
  if (get("inventoryTable")) {
    checkLogin();
    loadSavedRows();
  }
};
