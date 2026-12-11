/**
 * Austria Limo Service - Dispatch Console
 */
(function () {
  const SALT = "ALS_WKO_2026_VIENNA";
  const ID_HASH = "63ce222ad04a473a400f56e01f47c3398e45b330cc5cf3da1471c615928248c4";
  const PW_HASH = "83e693a63fcb7bcaa34aabd256f23a78eaa096cba42f6b09e90ab8ba57982f65";
  const SESSION_KEY = "als_dispatch_auth";
  const STORAGE_KEY = "als_tour_requests";

  let requests = [];
  let statusFilter = "all";
  let searchQuery = "";

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function verifyCredentials(id, password) {
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, password })
      });
      if (res.ok) return { ok: true, mode: "server" };
      if (res.status === 401) return { ok: false, mode: "server" };
    } catch (_) {
      // Fall back to hashed static verification when no backend server is present
    }

    if (window.crypto && window.crypto.subtle) {
      const [hId, hPw] = await Promise.all([
        sha256Hex(`${SALT}:${id}`),
        sha256Hex(`${SALT}:${password}`)
      ]);
      return { ok: hId === ID_HASH && hPw === PW_HASH, mode: "static" };
    }

    return { ok: false, mode: "static" };
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readLocalRequests() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalRequests(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function mergeRequests(serverList, localList) {
    const byId = new Map();
    [...serverList, ...localList].forEach((item) => {
      if (item && item.id && !byId.has(item.id)) {
        byId.set(item.id, item);
      }
    });
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }

  async function loadRequests() {
    const localList = readLocalRequests();
    let serverList = [];
    try {
      const res = await fetch("/api/requests", { cache: "no-store" });
      if (res.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        showLogin();
        return;
      }
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) serverList = json;
      }
    } catch (_) {}
    requests = mergeRequests(serverList, localList);
    renderDashboard();
  }

  async function updateRequestStatus(id, newStatus) {
    requests = requests.map((r) => (r.id === id ? { ...r, status: newStatus } : r));
    writeLocalRequests(requests);
    renderDashboard();

    try {
      await fetch("/api/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus })
      });
    } catch (_) {}
  }

  async function deleteRequest(id) {
    requests = requests.filter((r) => r.id !== id);
    writeLocalRequests(requests);
    renderDashboard();

    try {
      await fetch(`/api/requests?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch (_) {}
  }

  async function clearAllRequests() {
    if (!requests.length) return;
    if (!window.confirm("Delete all stored tour & transfer requests?")) return;
    requests = [];
    writeLocalRequests([]);
    renderDashboard();

    try {
      await fetch("/api/requests?id=all", { method: "DELETE" });
    } catch (_) {}
  }

  function formatTimestamp(iso) {
    if (!iso) return "Just now";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function renderKpis() {
    const totalEl = document.getElementById("kpiTotal");
    const pendingEl = document.getElementById("kpiPending");
    const confirmedEl = document.getElementById("kpiConfirmed");
    const revenueEl = document.getElementById("kpiRevenue");

    const pendingCount = requests.filter((r) => (r.status || "Pending") === "Pending").length;
    const confirmedCount = requests.filter((r) => r.status === "Confirmed" || r.status === "Completed").length;
    const totalRevenue = requests.reduce((sum, r) => {
      if (r.status === "Cancelled") return sum;
      return sum + (typeof r.totalEuro === "number" ? r.totalEuro : 0);
    }, 0);

    if (totalEl) totalEl.textContent = String(requests.length);
    if (pendingEl) pendingEl.textContent = String(pendingCount);
    if (confirmedEl) confirmedEl.textContent = String(confirmedCount);
    if (revenueEl) revenueEl.textContent = "€" + totalRevenue.toLocaleString("en-US");
  }

  function renderDashboard() {
    renderKpis();
    const listEl = document.getElementById("adminRequestsList");
    if (!listEl) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = requests.filter((req) => {
      const status = req.status || "Pending";
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        req.id,
        req.name,
        req.phone,
        req.email,
        req.routeLabel,
        req.vehicleName,
        req.pickup,
        req.dropoff,
        req.flight,
        req.notes,
        req.date
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="admin-empty">
          <h3 style="font-family:var(--font-serif);font-size:24px;margin-bottom:8px;">No Matching Tour Requests</h3>
          <p style="color:var(--text-muted);margin-bottom:18px;">
            ${requests.length ? "Try clearing your search or status filter." : "Tour and transfer requests submitted through the booking form will appear here automatically."}
          </p>
          <a href="contact.html#booking" class="btn-outline">Open Booking Form →</a>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((req) => {
        const status = req.status || "Pending";
        const statusClass = "status-" + status.toLowerCase();
        const waText = encodeURIComponent(
          `Hello ${req.name || "Guest"}, thank you for booking with Austria Limo Service (${req.id}). We have received your ${req.vehicleName} request for ${req.routeShort || req.routeLabel} on ${req.date} at ${req.time} (Fixed fare: ${req.priceLabel}).`
        );
        const rawPhone = String(req.phone || "").replace(/[^0-9]/g, "");
        const waUrl = rawPhone
          ? `https://wa.me/${rawPhone}?text=${waText}`
          : `https://wa.me/436601234567?text=${waText}`;

        return `
          <article class="admin-request-card" data-request-id="${escapeHtml(req.id)}">
            <div class="admin-req-head">
              <div class="admin-req-id">
                <span class="admin-req-ref">${escapeHtml(req.id)}</span>
                <span class="admin-status-badge ${escapeHtml(statusClass)}">${escapeHtml(status)}</span>
                <span class="admin-req-date">Submitted ${escapeHtml(formatTimestamp(req.createdAt))}</span>
              </div>
              <strong style="font-family:var(--font-serif);font-size:22px;color:#fff;">${escapeHtml(req.priceLabel || "Custom")}</strong>
            </div>

            <div class="admin-req-grid">
              <div class="admin-field-item">
                <span>Guest Name</span>
                <strong>${escapeHtml(req.name || "—")}</strong>
              </div>
              <div class="admin-field-item">
                <span>Phone / WhatsApp</span>
                <strong>${escapeHtml(req.phone || "—")}</strong>
              </div>
              <div class="admin-field-item">
                <span>Email</span>
                <strong>${escapeHtml(req.email || "—")}</strong>
              </div>
              <div class="admin-field-item">
                <span>Selected Vehicle</span>
                <strong>${escapeHtml(req.vehicleName || "—")}</strong>
              </div>

              <div class="admin-field-item">
                <span>Tour / Route</span>
                <strong>${escapeHtml(req.routeLabel || req.routeShort || "—")}${req.isRoundTrip ? " (Round-Trip)" : ""}${req.hours ? ` (${escapeHtml(req.hours)} hrs)` : ""}</strong>
              </div>
              <div class="admin-field-item">
                <span>Travel Date &amp; Time</span>
                <strong>${escapeHtml(req.date || "—")} at ${escapeHtml(req.time || "—")}</strong>
              </div>
              <div class="admin-field-item">
                <span>Pickup → Drop-off</span>
                <strong>${escapeHtml(req.pickup || "—")} → ${escapeHtml(req.dropoff || "—")}</strong>
              </div>
              <div class="admin-field-item">
                <span>Passengers / Flight</span>
                <strong>${escapeHtml(req.passengers || "—")} Pax${req.flight ? ` · ${escapeHtml(req.flight)}` : ""}</strong>
              </div>
            </div>

            <div class="admin-req-footer">
              <div style="font-size:13px;color:var(--text-secondary);">
                <strong style="color:var(--text-muted);font-weight:600;">Notes:</strong>
                ${req.notes ? escapeHtml(req.notes) : "<span style='opacity:.6;'>None</span>"}
              </div>
              <div class="admin-req-actions">
                <select class="form-control admin-status-select" data-status-select="${escapeHtml(req.id)}" aria-label="Update status for ${escapeHtml(req.id)}">
                  <option value="Pending"${status === "Pending" ? " selected" : ""}>Pending</option>
                  <option value="Confirmed"${status === "Confirmed" ? " selected" : ""}>Confirmed</option>
                  <option value="Completed"${status === "Completed" ? " selected" : ""}>Completed</option>
                  <option value="Cancelled"${status === "Cancelled" ? " selected" : ""}>Cancelled</option>
                </select>
                <a href="${waUrl}" target="_blank" rel="noopener" class="btn-outline" style="padding:7px 14px;font-size:12.5px;">WhatsApp Guest</a>
                <button type="button" class="admin-btn-danger" data-delete-request="${escapeHtml(req.id)}">Delete</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-status-select]").forEach((sel) => {
      sel.addEventListener("change", () => {
        updateRequestStatus(sel.dataset.statusSelect, sel.value);
      });
    });

    listEl.querySelectorAll("[data-delete-request]").forEach((btn) => {
      btn.addEventListener("click", () => {
        deleteRequest(btn.dataset.deleteRequest);
      });
    });
  }

  function exportCsv() {
    if (!requests.length) return;
    const headers = [
      "Reference",
      "Status",
      "Submitted",
      "Guest Name",
      "Phone",
      "Email",
      "Route",
      "Vehicle",
      "Fare",
      "Date",
      "Time",
      "Passengers",
      "Flight",
      "Pickup",
      "Dropoff",
      "Notes"
    ];
    const rows = requests.map((r) =>
      [
        r.id,
        r.status || "Pending",
        r.createdAt,
        r.name,
        r.phone,
        r.email,
        r.routeLabel,
        r.vehicleName,
        r.priceLabel,
        r.date,
        r.time,
        r.passengers,
        r.flight,
        r.pickup,
        r.dropoff,
        r.notes
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `als-tour-requests-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function showDashboard() {
    const loginSec = document.getElementById("adminLoginSection");
    const dashSec = document.getElementById("adminDashboardSection");
    if (loginSec) loginSec.style.display = "none";
    if (dashSec) dashSec.style.display = "block";
    loadRequests();
  }

  function showLogin() {
    const loginSec = document.getElementById("adminLoginSection");
    const dashSec = document.getElementById("adminDashboardSection");
    if (loginSec) loginSec.style.display = "block";
    if (dashSec) dashSec.style.display = "none";
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const loginForm = document.getElementById("adminLoginForm");
    const loginError = document.getElementById("adminLoginError");
    const idInput = document.getElementById("adminIdInput");
    const passInput = document.getElementById("adminPassInput");
    const togglePassBtn = document.getElementById("togglePassBtn");

    if (togglePassBtn && passInput) {
      togglePassBtn.addEventListener("click", () => {
        const isPass = passInput.type === "password";
        passInput.type = isPass ? "text" : "password";
        togglePassBtn.textContent = isPass ? "Hide" : "Show";
      });
    }

    let hasServerSession = false;
    try {
      const sessRes = await fetch("/api/admin/session", { cache: "no-store" });
      if (sessRes.ok) {
        const sessJson = await sessRes.json();
        hasServerSession = Boolean(sessJson && sessJson.authenticated);
      } else if (sessionStorage.getItem(SESSION_KEY) === "authenticated") {
        hasServerSession = true;
      }
    } catch (_) {
      hasServerSession = sessionStorage.getItem(SESSION_KEY) === "authenticated";
    }

    if (hasServerSession) {
      showDashboard();
    }

    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const enteredId = (idInput?.value || "").trim();
        const enteredPass = passInput?.value || "";
        const result = await verifyCredentials(enteredId, enteredPass);

        if (result.ok) {
          sessionStorage.setItem(SESSION_KEY, "authenticated");
          if (loginError) loginError.classList.remove("visible");
          showDashboard();
        } else {
          if (loginError) loginError.classList.add("visible");
        }
      });
    }

    const logoutBtn = document.getElementById("adminLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        sessionStorage.removeItem(SESSION_KEY);
        try {
          await fetch("/api/admin/logout", { method: "POST" });
        } catch (_) {}
        if (passInput) passInput.value = "";
        showLogin();
      });
    }

    const refreshBtn = document.getElementById("refreshRequestsBtn");
    if (refreshBtn) refreshBtn.addEventListener("click", loadRequests);

    const exportBtn = document.getElementById("exportCsvBtn");
    if (exportBtn) exportBtn.addEventListener("click", exportCsv);

    const clearBtn = document.getElementById("clearAllRequestsBtn");
    if (clearBtn) clearBtn.addEventListener("click", clearAllRequests);

    const searchInput = document.getElementById("adminSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value;
        renderDashboard();
      });
    }

    document.querySelectorAll("#adminStatusTabs .rate-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll("#adminStatusTabs .rate-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        statusFilter = tab.dataset.status || "all";
        renderDashboard();
      });
    });
  });
})();
