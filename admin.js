const apiBase = "/api/bookings";

async function fetchBookings(filterDate) {
  const url = filterDate ? `${apiBase}?date=${encodeURIComponent(filterDate)}` : apiBase;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch bookings');
  return res.json();
}

function renderRow(b) {
  const tr = document.createElement("tr");
  tr.dataset.id = b.id;
  tr.innerHTML = `
    <td>${new Date(b.createdAt).toLocaleString()}</td>
    <td>${b.serviceName || b.service || "-"}</td>
    <td>${b.barberName || b.barber || "-"}</td>
    <td>${b.date || "-"}</td>
    <td>${b.time || "-"}</td>
    <td><a href="mailto:${b.email}">${b.email || "-"}</a></td>
    <td><span class="status ${b.status}">${b.status}</span></td>
    <td class="admin-controls">
      <div class="row-actions">
        <button class="small-btn" data-action="complete" data-id="${b.id}">Complete</button>
        <button class="small-btn" data-action="cancel" data-id="${b.id}">Cancel</button>
        <button class="small-btn" data-action="delete" data-id="${b.id}">Delete</button>
      </div>
    </td>
  `;
  return tr;
}

async function loadAndRender() {
  const tbody = document.querySelector("#bookings-table tbody");
  tbody.innerHTML = "";

  const filterDate = document.getElementById("filter-date")?.value || null;
  const statusFilter = document.getElementById("filter-status")?.value || '';
  const q = document.getElementById("q")?.value?.trim().toLowerCase() || '';

  try {
    let bookings = await fetchBookings(filterDate);
    if (statusFilter) bookings = bookings.filter(b => (b.status||'').toLowerCase() === statusFilter);
    if (q) {
      bookings = bookings.filter(b =>
        (b.email||'').toLowerCase().includes(q) ||
        (b.serviceName||b.service||'').toLowerCase().includes(q) ||
        (b.barberName||b.barber||'').toLowerCase().includes(q)
      );
    }
    bookings.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    bookings.forEach(b => tbody.appendChild(renderRow(b)));
  } catch (err) {
    console.error('loadAndRender error', err);
  }
}

// action handlers
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  try {
    if (action === "delete") {
      if (!confirm("Delete this booking?")) return;
      await fetch(`${apiBase}/${id}`, { method: "DELETE" });
    } else if (action === "complete") {
      await fetch(`${apiBase}/${id}`, {
        method: "PUT",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ status: "completed" })
      });
    } else if (action === "cancel") {
      if (!confirm("Cancel this booking?")) return;
      await fetch(`${apiBase}/${id}`, {
        method: "PUT",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ status: "cancelled" })
      });
    }

    // refresh immediately after action
    await loadAndRender();
  } catch (err) {
    console.error('action error', err);
    alert('Action failed');
  }
});

// wire up controls + polling
document.getElementById("refresh")?.addEventListener("click", loadAndRender);
document.getElementById("filter-date")?.addEventListener("change", loadAndRender);
document.getElementById("filter-status")?.addEventListener("change", loadAndRender);
document.getElementById("q")?.addEventListener("input", () => {
  clearTimeout(window._adminSearchTimer);
  window._adminSearchTimer = setTimeout(loadAndRender, 200);
});

// poll for updates every 8 seconds
const POLL_INTERVAL = 8000;
let pollHandle = setInterval(loadAndRender, POLL_INTERVAL);

// initial load
loadAndRender();