let medicines = JSON.parse(localStorage.getItem("medicines")) || [];
let activities = JSON.parse(localStorage.getItem("activities")) || [];

const $ = id => document.getElementById(id);

function saveData() {
  localStorage.setItem("medicines", JSON.stringify(medicines));
  localStorage.setItem("activities", JSON.stringify(activities));
}

function addActivity(message) {
  activities.unshift({
    message,
    time: new Date().toLocaleString("en-IN")
  });

  activities = activities.slice(0, 20);
  saveData();
  renderActivities();
}

function openForm() {
  $("addMedicine").scrollIntoView({ behavior: "smooth" });
  $("name").focus();
}

function resetForm() {
  $("medicineForm").reset();
  $("editId").value = "";
  $("minimum").value = 10;
  $("formTitle").textContent = "Add New Medicine";
  $("saveBtn").textContent = "Save Medicine";
}

$("medicineForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const id = $("editId").value;

  const medicine = {
    id: id || Date.now().toString(),
    name: $("name").value.trim(),
    batch: $("batch").value.trim(),
    expiry: $("expiry").value,
    quantity: Number($("quantity").value),
    minimum: Number($("minimum").value),
    mrp: Number($("mrp").value)
  };

  if (!medicine.name || !medicine.batch || !medicine.expiry) {
    alert("Please complete all required fields.");
    return;
  }

  if (
    medicine.quantity < 0 ||
    medicine.minimum < 0 ||
    medicine.mrp < 0
  ) {
    alert("Values cannot be negative.");
    return;
  }

  const duplicate = medicines.some(m =>
    m.batch.toLowerCase() === medicine.batch.toLowerCase() &&
    m.id !== medicine.id
  );

  if (duplicate) {
    alert("This batch number already exists.");
    return;
  }

  if (id) {
    const index = medicines.findIndex(m => m.id === id);

    if (index !== -1) {
      medicines[index] = medicine;
    }

    addActivity("Updated medicine: " + medicine.name);
  } else {
    medicines.push(medicine);
    addActivity("Added medicine: " + medicine.name);
  }

  saveData();
  resetForm();
  renderAll();

  alert("Medicine saved successfully!");
});

function editMedicine(id) {
  const medicine = medicines.find(m => m.id === id);

  if (!medicine) return;

  $("editId").value = medicine.id;
  $("name").value = medicine.name;
  $("batch").value = medicine.batch;
  $("expiry").value = medicine.expiry;
  $("quantity").value = medicine.quantity;
  $("minimum").value = medicine.minimum;
  $("mrp").value = medicine.mrp;

  $("formTitle").textContent = "Edit Medicine";
  $("saveBtn").textContent = "Update Medicine";

  openForm();
}

function deleteMedicine(id) {
  const medicine = medicines.find(m => m.id === id);

  if (!medicine) return;

  if (confirm("Are you sure you want to delete " + medicine.name + "?")) {
    medicines = medicines.filter(m => m.id !== id);

    addActivity("Deleted medicine: " + medicine.name);

    saveData();
    renderAll();
  }
}

function getStatus(medicine) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(medicine.expiry + "T00:00:00");
  const days = Math.ceil((expiry - today) / 86400000);

  if (days < 0) {
    return {
      text: "Expired",
      className: "expired"
    };
  }

  if (days <= 60) {
    return {
      text: "Expiring Soon",
      className: "expiring"
    };
  }

  if (medicine.quantity <= medicine.minimum) {
    return {
      text: "Low Stock",
      className: "low-stock"
    };
  }

  return {
    text: "In Stock",
    className: "in-stock"
  };
}

function formatDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString("en-IN");
}

function renderDashboard() {
  const totalMedicines = medicines.length;

  const totalUnits = medicines.reduce(
    (sum, m) => sum + m.quantity, 0
  );

  const stockValue = medicines.reduce(
    (sum, m) => sum + (m.quantity * m.mrp), 0
  );

  const lowStock = medicines.filter(
    m => m.quantity <= m.minimum
  ).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiringSoon = medicines.filter(m => {
    const expiry = new Date(m.expiry + "T00:00:00");
    const days = Math.ceil((expiry - today) / 86400000);

    return days >= 0 && days <= 60;
  }).length;

  $("totalMedicines").textContent = totalMedicines;
  $("totalUnits").textContent = totalUnits;

  $("stockValue").textContent = stockValue.toLocaleString(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }
  );

  $("lowStock").textContent = lowStock;
  $("expiringSoon").textContent = expiringSoon;
}

function renderMedicines() {
  const search = $("search").value.toLowerCase();

  const filtered = medicines.filter(m =>
    m.name.toLowerCase().includes(search) ||
    m.batch.toLowerCase().includes(search)
  );

  const list = $("medicineList");

  list.innerHTML = "";

  $("emptyMessage").style.display =
    filtered.length === 0 ? "block" : "none";

  filtered.forEach(m => {
    const status = getStatus(m);

    const row = document.createElement("tr");

    const values = [
      m.name,
      m.batch,
      formatDate(m.expiry),
      m.quantity,
      "₹" + m.mrp.toFixed(2),
      "₹" + (m.quantity * m.mrp).toFixed(2)
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      row.appendChild(td);
    });

    const statusCell = document.createElement("td");
    const badge = document.createElement("span");

    badge.className = "status " + status.className;
    badge.textContent = status.text;

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    const actions = document.createElement("td");

    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.className = "action-btn edit-btn";
    edit.addEventListener("click", () => editMedicine(m.id));

    const del = document.createElement("button");
    del.textContent = "Delete";
    del.className = "action-btn delete-btn";
    del.addEventListener("click", () => deleteMedicine(m.id));

    actions.appendChild(edit);
    actions.appendChild(del);

    row.appendChild(actions);
    list.appendChild(row);
  });
}

function renderActivities() {
  const container = $("activityList");

  container.innerHTML = "";

  if (activities.length === 0) {
    container.innerHTML =
      '<p class="empty">No recent activity.</p>';
    return;
  }

  activities.forEach(activity => {
    const item = document.createElement("div");

    item.className = "activity-item";

    const message = document.createElement("div");
    message.textContent = "• " + activity.message;

    const time = document.createElement("small");
    time.textContent = activity.time;

    item.appendChild(message);
    item.appendChild(time);

    container.appendChild(item);
  });
}

function renderAll() {
  renderDashboard();
  renderMedicines();
  renderActivities();
}

$("search").addEventListener("input", renderMedicines);

renderAll();