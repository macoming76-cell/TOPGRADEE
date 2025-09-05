// Load all inventory data across categories & sheets
function loadData() {
  const tbody = document.querySelector("#dashboardTable tbody");
  tbody.innerHTML = ""; 

  // Loop through all localStorage keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key.startsWith("inventoryData_")) {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");

      saved.forEach((rowData, index) => {
        const row = tbody.insertRow();

        // Row data cells (only the inventory values)
        rowData.forEach(val => {
          const cell = row.insertCell();
          cell.textContent = val;
        });

        // Delete button (last column)
        const actionCell = row.insertCell();
        actionCell.innerHTML = `<button class="orange" onclick="deleteRow('${key}', ${index})">Delete</button>`;
      });
    }
  }
}

// Add more empty row manually in dashboard
function addMore() {
  const tbody = document.querySelector("#dashboardTable tbody");
  const row = tbody.insertRow();
  for (let i = 0; i < 11; i++) { // 11 data cols
    const cell = row.insertCell();
    cell.textContent = "";
  }
  row.insertCell().textContent = "—"; // delete placeholder
}

// Delete one row from the correct sheet
function deleteRow(key, index) {
  if (confirm("Delete this row?")) {
    let saved = JSON.parse(localStorage.getItem(key) || "[]");
    saved.splice(index, 1); // remove row
    localStorage.setItem(key, JSON.stringify(saved));
    loadData(); // refresh table
  }
}

// Clear ALL saved inventory (only inventory keys)
function clearData() {
  if (confirm("Are you sure you want to clear ALL saved data?")) {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key.startsWith("inventoryData_")) {
        localStorage.removeItem(key);
      }
    }
    loadData();
  }
}

// Return to main inventory page
function returnToMain() {
  window.location.href = "index.html";
}

// Initialize on load
window.onload = loadData;
