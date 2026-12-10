/**
 * Austria Limo Service - Interactive Navigation, Rate Card & Live Booking Calculator
 */
(function () {
  const DATA = window.ALS_DATA;
  if (!DATA) return;

  const state = {
    region: "IN", // 'IN' | 'AT' | 'EU'
    rateFilter: "all", // 'all' | 'e-class' | 'v-class' | 's-class'
    selectedRouteId: "vie-to-hotel",
    selectedVehicleId: "v-class",
    hours: 3,
    isRoundTrip: false
  };

  function formatEuro(amount) {
    if (amount === null || amount === undefined) return "On Request";
    return "€" + Number(amount).toLocaleString("en-US");
  }

  function formatInrHint(euroAmount) {
    if (!euroAmount || state.region !== "IN") return "";
    const inr = Math.round(euroAmount * DATA.eurToInrApprox);
    return `≈ ₹${inr.toLocaleString("en-IN")} INR`;
  }

  function getRouteById(id) {
    return DATA.routes.find((r) => r.id === id) || DATA.routes[0];
  }

  /* --------------------------------------------------------------------------
     Header Scroll, Mobile Menu & Region Selector
     -------------------------------------------------------------------------- */
  function initHeader() {
    const header = document.querySelector(".site-header");
    if (header && !header.classList.contains("solid")) {
      const onScroll = () => {
        if (window.scrollY > 36) header.classList.add("scrolled");
        else header.classList.remove("scrolled");
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    const mobileBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener("click", () => {
        navLinks.classList.toggle("open");
      });
    }

    // Region switcher
    const regionSelector = document.getElementById("regionSelector");
    const regionPill = document.getElementById("regionPill");
    const regionCodeEl = document.getElementById("regionCode");
    const regionFlagEl = document.getElementById("regionFlag");

    const flags = {
      IN: `<svg viewBox="0 0 24 24" width="18" height="18"><rect width="24" height="8" fill="#FF9933"/><rect y="8" width="24" height="8" fill="#FFFFFF"/><rect y="16" width="24" height="8" fill="#138808"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="#000080" stroke-width="1.2"/></svg>`,
      AT: `<svg viewBox="0 0 24 24" width="18" height="18"><rect width="24" height="8" fill="#ED2939"/><rect y="8" width="24" height="8" fill="#FFFFFF"/><rect y="16" width="24" height="8" fill="#ED2939"/></svg>`,
      EU: `<svg viewBox="0 0 24 24" width="18" height="18"><rect width="24" height="24" fill="#003399"/><circle cx="12" cy="12" r="6" fill="none" stroke="#FFCC00" stroke-width="2" stroke-dasharray="1.5 2.5"/></svg>`
    };

    if (regionSelector && regionPill) {
      regionPill.addEventListener("click", (e) => {
        e.stopPropagation();
        regionSelector.classList.toggle("open");
      });

      document.addEventListener("click", () => regionSelector.classList.remove("open"));

      regionSelector.querySelectorAll(".region-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.region = btn.dataset.region;
          if (regionCodeEl) regionCodeEl.textContent = state.region;
          if (regionFlagEl && flags[state.region]) regionFlagEl.innerHTML = flags[state.region];
          regionSelector.querySelectorAll(".region-option").forEach((o) => o.classList.remove("active"));
          btn.classList.add("active");
          regionSelector.classList.remove("open");
          updateBookingSummary();
          renderRateTable();
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     Hero Quick Booking Bar (1:1 Interactive Search)
     -------------------------------------------------------------------------- */
  function initQuickBar() {
    const swapBtn = document.getElementById("quickSwapBtn");
    const pickupEl = document.getElementById("quickPickup");
    const dropoffEl = document.getElementById("quickDropoff");
    const dateEl = document.getElementById("quickDate");
    const paxEl = document.getElementById("quickPassengers");
    const checkBtn = document.getElementById("quickCheckBtn");

    if (dateEl && !dateEl.value) {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
      dateEl.value = tomorrow;
      dateEl.min = new Date().toISOString().split("T")[0];
    }

    if (swapBtn && pickupEl && dropoffEl) {
      swapBtn.addEventListener("click", () => {
        const tmp = pickupEl.value;
        pickupEl.value = dropoffEl.value;
        dropoffEl.value = tmp;
      });
    }

    if (checkBtn) {
      checkBtn.addEventListener("click", () => {
        const pickupText = (pickupEl ? pickupEl.value : "").toLowerCase();
        const dropoffText = (dropoffEl ? dropoffEl.value : "").toLowerCase();
        const pax = paxEl ? parseInt(paxEl.value, 10) || 2 : 2;
        const travelDate = dateEl ? dateEl.value : "";

        // Match route intelligently
        let matchedRouteId = "vie-to-hotel";
        if (dropoffText.includes("airport") || dropoffText.includes("vie")) {
          matchedRouteId = "hotel-to-vie";
        } else if (dropoffText.includes("wachau") || pickupText.includes("wachau")) {
          matchedRouteId = "wachau-valley-tour";
        } else if (dropoffText.includes("city") || dropoffText.includes("tour")) {
          matchedRouteId = "vienna-city-tour";
        } else if (dropoffText.includes("bratislava")) {
          matchedRouteId = "vienna-bratislava";
        } else if (dropoffText.includes("budapest")) {
          matchedRouteId = "vienna-budapest";
        } else if (dropoffText.includes("salzburg")) {
          matchedRouteId = "vienna-salzburg";
        } else if (dropoffText.includes("hallstatt")) {
          matchedRouteId = "vienna-hallstatt";
        } else if (dropoffText.includes("prague")) {
          matchedRouteId = "vienna-prague";
        } else if (dropoffText.includes("munich")) {
          matchedRouteId = "vienna-munich";
        } else if (dropoffText.includes("innsbruck")) {
          matchedRouteId = "vienna-innsbruck";
        }

        // Auto-select V-Class if 4-6 passengers
        const preferredVehicle = pax >= 4 ? "v-class" : state.selectedVehicleId;

        const bookingSection = document.getElementById("booking");
        if (bookingSection) {
          applySelectionToForm(matchedRouteId, preferredVehicle, {
            pickupCustom: pickupEl && pickupEl.value ? pickupEl.value : null,
            dropoffCustom: dropoffEl && dropoffEl.value ? dropoffEl.value : null,
            date: travelDate,
            passengers: pax
          });
          bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          const params = new URLSearchParams({
            route: matchedRouteId,
            vehicle: preferredVehicle,
            pax: String(pax),
            date: travelDate
          });
          window.location.href = `contact.html?${params.toString()}#booking`;
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     Official Rate Card Table
     -------------------------------------------------------------------------- */
  function renderRateTable() {
    const tbody = document.getElementById("rateTableBody");
    const theadRow = document.getElementById("rateTableHead");
    if (!tbody || !theadRow) return;

    const filter = state.rateFilter;
    if (filter === "all") {
      theadRow.innerHTML = `
        <th>Route / Service</th>
        <th>Distance / Duration</th>
        <th>E-Class <small style="display:block;font-weight:400;opacity:.7;text-transform:none;">1–3 Pax</small></th>
        <th>V-Class <small style="display:block;font-weight:400;opacity:.7;text-transform:none;">1–6 Pax</small></th>
        <th>S-Class <small style="display:block;font-weight:400;opacity:.7;text-transform:none;">1–3 Pax VIP</small></th>
        <th></th>
      `;
    } else {
      const v = DATA.vehicles[filter];
      theadRow.innerHTML = `
        <th>Route / Service</th>
        <th>Distance / Duration</th>
        <th>${v.name} Rate</th>
        <th></th>
      `;
    }

    tbody.innerHTML = DATA.routes
      .map((route) => {
        const suffix = route.unit === "hourly" ? "/hr" : "";
        if (filter === "all") {
          const eVal = route.prices["e-class"];
          const vVal = route.prices["v-class"];
          const sVal = route.prices["s-class"];
          return `
            <tr>
              <td class="route-name-cell">
                <strong>${route.label}</strong>
                <span>${route.pickupDefault} → ${route.dropoffDefault}</span>
              </td>
              <td>${route.distance}<br><span style="font-size:12px;color:var(--text-muted)">${route.duration}</span></td>
              <td class="price-cell">${eVal ? formatEuro(eVal) + suffix : "On Request"}${eVal && state.region === "IN" ? `<small>${formatInrHint(eVal)}</small>` : ""}</td>
              <td class="price-cell">${vVal ? formatEuro(vVal) + suffix : "On Request"}${vVal && state.region === "IN" ? `<small>${formatInrHint(vVal)}</small>` : ""}</td>
              <td class="price-cell">${sVal ? formatEuro(sVal) + suffix : "On Request"}${sVal && state.region === "IN" ? `<small>${formatInrHint(sVal)}</small>` : ""}</td>
              <td style="text-align:right;">
                <button type="button" class="btn-row-book" data-book-route="${route.id}">Book Route →</button>
              </td>
            </tr>
          `;
        } else {
          const val = route.prices[filter];
          return `
            <tr>
              <td class="route-name-cell">
                <strong>${route.label}</strong>
                <span>${route.pickupDefault} → ${route.dropoffDefault}</span>
              </td>
              <td>${route.distance}<br><span style="font-size:12px;color:var(--text-muted)">${route.duration}</span></td>
              <td class="price-cell">${val ? formatEuro(val) + suffix : "On Request"}${val && state.region === "IN" ? `<small>${formatInrHint(val)}</small>` : ""}</td>
              <td style="text-align:right;">
                <button type="button" class="btn-row-book" data-book-route="${route.id}" data-book-vehicle="${filter}">Select ${DATA.vehicles[filter].name.replace("Mercedes-Benz ", "")} →</button>
              </td>
            </tr>
          `;
        }
      })
      .join("");

    tbody.querySelectorAll("[data-book-route]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const routeId = btn.dataset.bookRoute;
        const vehicleId = btn.dataset.bookVehicle || state.selectedVehicleId;
        const bookingSection = document.getElementById("booking");
        if (bookingSection) {
          applySelectionToForm(routeId, vehicleId);
          bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.location.href = `contact.html?route=${encodeURIComponent(routeId)}&vehicle=${encodeURIComponent(vehicleId)}#booking`;
        }
      });
    });
  }

  function initRateTabs() {
    const tabs = document.querySelectorAll(".rate-tab");
    if (!tabs.length) return;
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        state.rateFilter = tab.dataset.filter || "all";
        renderRateTable();
      });
    });
    renderRateTable();
  }

  /* --------------------------------------------------------------------------
     Booking Form + Live Pricing Calculator
     -------------------------------------------------------------------------- */
  function calculatePriceBreakdown() {
    const route = getRouteById(state.selectedRouteId);
    const vehicleId = state.selectedVehicleId;
    const baseRate = route.prices[vehicleId];

    if (baseRate === null || baseRate === undefined) {
      return {
        route,
        vehicle: DATA.vehicles[vehicleId],
        isOnRequest: true,
        totalEuro: null,
        lineItems: [{ label: route.label, value: "Custom Quote" }]
      };
    }

    if (route.unit === "hourly") {
      const total = baseRate * state.hours;
      return {
        route,
        vehicle: DATA.vehicles[vehicleId],
        isOnRequest: false,
        totalEuro: total,
        lineItems: [
          { label: `Hourly Chauffeur (${formatEuro(baseRate)}/hr × ${state.hours} hrs)`, value: formatEuro(total) }
        ]
      };
    }

    const lineItems = [{ label: route.shortLabel, value: formatEuro(baseRate) }];
    let total = baseRate;

    if (state.isRoundTrip) {
      let returnPrice = baseRate;
      if (route.id === "vie-to-hotel") {
        returnPrice = getRouteById("hotel-to-vie").prices[vehicleId];
      } else if (route.id === "hotel-to-vie") {
        returnPrice = getRouteById("vie-to-hotel").prices[vehicleId];
      }
      total += returnPrice;
      lineItems.push({ label: "Return Transfer", value: formatEuro(returnPrice) });
    }

    return {
      route,
      vehicle: DATA.vehicles[vehicleId],
      isOnRequest: false,
      totalEuro: total,
      lineItems
    };
  }

  function updateVehicleRadioPrices() {
    const route = getRouteById(state.selectedRouteId);
    const suffix = route.unit === "hourly" ? "/hr" : "";
    document.querySelectorAll("[data-vrc-price]").forEach((el) => {
      const vid = el.dataset.vrcPrice;
      const price = route.prices[vid];
      el.textContent = price ? `${formatEuro(price)}${suffix}` : "On Request";
    });
  }

  function updateBookingSummary() {
    const routeSelect = document.getElementById("bookRoute");
    if (!routeSelect) return;

    updateVehicleRadioPrices();
    const breakdown = calculatePriceBreakdown();

    const hoursWrap = document.getElementById("hoursFieldWrap");
    const roundTripWrap = document.getElementById("roundTripWrap");
    if (hoursWrap) {
      hoursWrap.style.display = breakdown.route.unit === "hourly" ? "flex" : "none";
    }
    if (roundTripWrap) {
      const allowRoundTrip = breakdown.route.unit === "fixed" && breakdown.route.id !== "wachau-valley-tour";
      roundTripWrap.style.display = allowRoundTrip ? "flex" : "none";
      if (!allowRoundTrip) state.isRoundTrip = false;
    }

    const sumRoute = document.getElementById("summaryRoute");
    const sumVehicle = document.getElementById("summaryVehicle");
    const sumDuration = document.getElementById("summaryDuration");
    const sumLines = document.getElementById("summaryLineItems");
    const sumTotal = document.getElementById("summaryTotalEuro");
    const sumInr = document.getElementById("summaryInrHint");

    if (sumRoute) sumRoute.textContent = breakdown.route.shortLabel;
    if (sumVehicle) sumVehicle.textContent = breakdown.vehicle.name;
    if (sumDuration) {
      sumDuration.textContent =
        breakdown.route.unit === "hourly"
          ? `${state.hours} Hours`
          : `${breakdown.route.distance} (${breakdown.route.duration})`;
    }
    if (sumLines) {
      sumLines.innerHTML = breakdown.lineItems
        .map((item) => `<div class="summary-row"><span>${item.label}</span><strong>${item.value}</strong></div>`)
        .join("");
    }
    if (sumTotal) {
      sumTotal.textContent = breakdown.isOnRequest ? "On Request" : formatEuro(breakdown.totalEuro);
    }
    if (sumInr) {
      const hint = !breakdown.isOnRequest ? formatInrHint(breakdown.totalEuro) : "";
      sumInr.textContent = hint ? `${hint} (indicative)` : "All Austrian tolls & VAT included";
    }
  }

  function applySelectionToForm(routeId, vehicleId, overrides) {
    const routeSelect = document.getElementById("bookRoute");
    if (routeId && routeSelect) {
      state.selectedRouteId = routeId;
      routeSelect.value = routeId;
      const r = getRouteById(routeId);
      const pickupInput = document.getElementById("bookPickup");
      const dropoffInput = document.getElementById("bookDropoff");
      if (pickupInput) pickupInput.value = (overrides && overrides.pickupCustom) || r.pickupDefault;
      if (dropoffInput) dropoffInput.value = (overrides && overrides.dropoffCustom) || r.dropoffDefault;
    }

    if (vehicleId) {
      state.selectedVehicleId = vehicleId;
      document.querySelectorAll(".vehicle-radio-card").forEach((card) => {
        const input = card.querySelector("input[type='radio']");
        const match = input && input.value === vehicleId;
        if (input) input.checked = match;
        card.classList.toggle("selected", Boolean(match));
      });
    }

    if (overrides && overrides.date) {
      const dateInput = document.getElementById("bookDate");
      if (dateInput) dateInput.value = overrides.date;
    }

    if (overrides && overrides.passengers) {
      const paxInput = document.getElementById("bookPassengers");
      if (paxInput) paxInput.value = String(overrides.passengers);
    }

    updateBookingSummary();
  }

  function initBookingForm() {
    const form = document.getElementById("bookingForm");
    const routeSelect = document.getElementById("bookRoute");
    if (!form || !routeSelect) return;

    // Populate route dropdown with prices visible!
    routeSelect.innerHTML = DATA.routes
      .map((r) => {
        const suffix = r.unit === "hourly" ? "/hr" : "";
        return `<option value="${r.id}">${r.label} — from ${formatEuro(r.prices["e-class"])}${suffix}</option>`;
      })
      .join("");

    // Default date
    const dateEl = document.getElementById("bookDate");
    if (dateEl && !dateEl.value) {
      dateEl.value = new Date(Date.now() + 86400000).toISOString().split("T")[0];
      dateEl.min = new Date().toISOString().split("T")[0];
    }

    routeSelect.addEventListener("change", () => {
      applySelectionToForm(routeSelect.value, state.selectedVehicleId);
    });

    document.querySelectorAll(".vehicle-radio-card").forEach((card) => {
      card.addEventListener("click", () => {
        const input = card.querySelector("input[type='radio']");
        if (input) applySelectionToForm(null, input.value);
      });
    });

    const hoursSelect = document.getElementById("bookHours");
    if (hoursSelect) {
      hoursSelect.addEventListener("change", () => {
        state.hours = parseInt(hoursSelect.value, 10) || 3;
        updateBookingSummary();
      });
    }

    const roundTripCheck = document.getElementById("bookRoundTrip");
    if (roundTripCheck) {
      roundTripCheck.addEventListener("change", () => {
        state.isRoundTrip = roundTripCheck.checked;
        updateBookingSummary();
      });
    }

    // Fleet card "Select Vehicle" buttons
    document.querySelectorAll("[data-select-vehicle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const vid = btn.dataset.selectVehicle;
        const bookingSection = document.getElementById("booking");
        if (bookingSection) {
          applySelectionToForm(null, vid);
          bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.location.href = `contact.html?vehicle=${encodeURIComponent(vid)}#booking`;
        }
      });
    });

    // Check URL params for pre-selection
    const params = new URLSearchParams(window.location.search);
    const urlRoute = params.get("route");
    const urlVehicle = params.get("vehicle");
    const urlPax = params.get("pax");
    const urlDate = params.get("date");

    applySelectionToForm(urlRoute || state.selectedRouteId, urlVehicle || state.selectedVehicleId, {
      passengers: urlPax,
      date: urlDate
    });

    // Form submit confirmation
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const breakdown = calculatePriceBreakdown();
      const name = (document.getElementById("bookName")?.value || "Valued Guest").trim();
      const email = (document.getElementById("bookEmail")?.value || "").trim();
      const phone = (document.getElementById("bookPhone")?.value || "").trim();
      const date = document.getElementById("bookDate")?.value || "";
      const time = document.getElementById("bookTime")?.value || "10:00";
      const pax = document.getElementById("bookPassengers")?.value || "2";
      const flight = (document.getElementById("bookFlight")?.value || "").trim();
      const pickup = (document.getElementById("bookPickup")?.value || breakdown.route.pickupDefault).trim();
      const dropoff = (document.getElementById("bookDropoff")?.value || breakdown.route.dropoffDefault).trim();
      const refCode = "ALS-" + Math.floor(100000 + Math.random() * 900000);

      const priceLabel = breakdown.isOnRequest ? "Custom VIP Quote" : formatEuro(breakdown.totalEuro);
      const confirmationBox = document.getElementById("bookingConfirmation");
      if (confirmationBox) {
        const waText = encodeURIComponent(
          `Hello Austria Limo Service! I would like to confirm booking ${refCode}:\n` +
            `• Route: ${breakdown.route.label}${state.isRoundTrip ? " (Round-Trip)" : ""}\n` +
            `• Vehicle: ${breakdown.vehicle.name}\n` +
            `• Quoted Fare: ${priceLabel}\n` +
            `• Date & Time: ${date} at ${time}\n` +
            `• Pickup: ${pickup}\n` +
            `• Drop-off: ${dropoff}\n` +
            `• Passengers: ${pax}${flight ? `\n• Flight: ${flight}` : ""}\n` +
            `• Name: ${name} (${phone})`
        );

        confirmationBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
            <strong style="font-size:16px;color:#fff;">Reservation Request Received — ${refCode}</strong>
            <span style="padding:4px 10px;border-radius:999px;background:rgba(40,180,110,0.25);font-size:12px;font-weight:700;">Fixed Fare Locked: ${priceLabel}</span>
          </div>
          <p style="color:rgba(255,255,255,0.84);margin-bottom:12px;">
            Thank you, <strong>${name}</strong>. Your <strong>${breakdown.vehicle.name}</strong> request for <strong>${breakdown.route.shortLabel}</strong> on <strong>${date} at ${time}</strong> (${pax} pax) has been prepared. Confirmation sent to <strong>${email || phone}</strong>.
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <a href="https://wa.me/436601234567?text=${waText}" target="_blank" rel="noopener" class="btn-card-primary" style="flex:0 1 auto;padding:10px 18px;font-size:13px;">Confirm Instantly on WhatsApp →</a>
          </div>
        `;
        confirmationBox.classList.add("visible");
        confirmationBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  }

  /* --------------------------------------------------------------------------
     Modal & FAQ Accordion
     -------------------------------------------------------------------------- */
  function initModalsAndFaq() {
    const watchBtn = document.getElementById("watchServiceBtn");
    const modal = document.getElementById("serviceModal");
    const closeBtn = document.getElementById("closeServiceModal");

    if (watchBtn && modal) {
      watchBtn.addEventListener("click", () => modal.classList.add("open"));
      if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.remove("open"));
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("open");
      });
    }

    document.querySelectorAll(".faq-question").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        if (item) item.classList.toggle("open");
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHeader();
    initQuickBar();
    initRateTabs();
    initBookingForm();
    initModalsAndFaq();
  });
})();
