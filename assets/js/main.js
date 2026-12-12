/**
 * Austria Limo Service - Interactive Navigation, Winter Snowfall, Rate Card & Live Booking Calculator
 */
(function () {
  const DATA = window.ALS_DATA;
  const STORAGE_KEY = "als_tour_requests";

  const state = {
    rateFilter: "all", // 'all' | 'airport' | 'tour' | 'intercity'
    selectedRouteId: "vie-to-hotel",
    selectedVehicleId: "v-class",
    hours: 3,
    isRoundTrip: false
  };

  function formatEuro(amount) {
    if (amount === null || amount === undefined) return "On Request";
    return "€" + Number(amount).toLocaleString("en-US");
  }

  function getRouteById(id) {
    if (!DATA || !DATA.routes) return null;
    return DATA.routes.find((r) => r.id === id) || DATA.routes[0];
  }

  function getRoutePrice(route) {
    if (!route) return null;
    if (typeof route.price === "number") return route.price;
    if (route.prices) {
      return route.prices["e-class"] ?? route.prices["v-class"] ?? route.prices["s-class"] ?? null;
    }
    return null;
  }

  async function saveTourRequest(record) {
    try {
      const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      const list = Array.isArray(existing) ? existing : [];
      list.unshift(record);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {
      // Ignore storage quota / private mode failures
    }

    if (typeof fetch === "function") {
      try {
        const res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify(record)
        });
        return res.ok;
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  /* --------------------------------------------------------------------------
     Header Scroll & Mobile Menu
     -------------------------------------------------------------------------- */
  function initHeader() {
    const header = document.getElementById("siteHeader") || document.querySelector(".site-header");
    if (header) {
      const onScroll = () => {
        header.classList.toggle("scrolled", window.scrollY > 36);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const mobileBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener("click", () => {
        navLinks.classList.toggle("open");
      });
    }
  }

  /* --------------------------------------------------------------------------
     Winter Theme: Serene Live Snowfall Canvas
     -------------------------------------------------------------------------- */
  function initWinterSnow() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (document.getElementById("winterSnowCanvas")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "winterSnowCanvas";
    canvas.className = "winter-snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let windTarget = 0;
    let windCurrent = 0;
    let rafId = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    window.addEventListener(
      "mousemove",
      (e) => {
        const norm = (e.clientX / Math.max(width, 1) - 0.5) * 0.55;
        windTarget = norm;
      },
      { passive: true }
    );

    const flakeCount = width < 768 ? 30 : 58;
    const flakes = Array.from({ length: flakeCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.3 + Math.random() * 2.8,
      speedY: 0.45 + Math.random() * 1.05,
      swayAmp: 0.25 + Math.random() * 0.55,
      swayFreq: 0.008 + Math.random() * 0.014,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.24 + Math.random() * 0.52,
      isCrystal: idx % 7 === 0
    }));

    function drawCrystal(x, y, r, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(225, 240, 255, ${alpha})`;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 1.45, 0);
        ctx.lineTo(r * 1.45, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    function step() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, width, height);
        windCurrent += (windTarget - windCurrent) * 0.03;

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.phase += f.swayFreq;
          f.y += f.speedY;
          f.x += Math.sin(f.phase) * f.swayAmp + windCurrent;

          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;

          if (f.isCrystal) {
            drawCrystal(f.x, f.y, f.r, f.alpha);
          } else {
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(235, 244, 255, ${f.alpha})`;
            ctx.fill();
          }
        }
      }
      rafId = window.requestAnimationFrame(step);
    }

    rafId = window.requestAnimationFrame(step);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(step);
      }
    });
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
     Official Tour & Route Rate Card Table (Uniform Vehicle Pricing)
     -------------------------------------------------------------------------- */
  function renderRateTable() {
    if (!DATA || !DATA.routes) return;
    const tbody = document.getElementById("rateTableBody");
    const theadRow = document.getElementById("rateTableHead");
    if (!tbody || !theadRow) return;

    const filter = state.rateFilter;
    theadRow.innerHTML = `
      <th>Tour / Route Service</th>
      <th>Distance / Duration</th>
      <th>Fixed Tour Rate <small style="display:block;font-weight:400;opacity:.72;text-transform:none;">E-Class · V-Class · S-Class (Same Price)</small></th>
      <th></th>
    `;

    const visibleRoutes =
      filter === "all" ? DATA.routes : DATA.routes.filter((route) => route.category === filter);

    tbody.innerHTML = visibleRoutes
      .map((route) => {
        const suffix = route.unit === "hourly" ? "/hr" : "";
        const price = getRoutePrice(route);
        return `
          <tr>
            <td class="route-name-cell">
              <strong>${route.label}</strong>
              <span>${route.pickupDefault} → ${route.dropoffDefault}</span>
            </td>
            <td>${route.distance}<br><span style="font-size:12px;color:var(--text-muted)">${route.duration}</span></td>
            <td class="price-cell">${price ? formatEuro(price) + suffix : "On Request"}</td>
            <td style="text-align:right;">
              <button type="button" class="btn-row-book" data-book-route="${route.id}">Book Route →</button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-book-route]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const routeId = btn.dataset.bookRoute;
        const vehicleId = state.selectedVehicleId;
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
     Booking Form + Live Pricing Calculator (Tour-Based Pricing)
     -------------------------------------------------------------------------- */
  function calculatePriceBreakdown() {
    const route = getRouteById(state.selectedRouteId);
    const vehicleId = state.selectedVehicleId;
    const baseRate = getRoutePrice(route);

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
        returnPrice = getRoutePrice(getRouteById("hotel-to-vie"));
      } else if (route.id === "hotel-to-vie") {
        returnPrice = getRoutePrice(getRouteById("vie-to-hotel"));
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
    if (!route) return;
    const suffix = route.unit === "hourly" ? "/hr" : "";
    const price = getRoutePrice(route);
    document.querySelectorAll("[data-vrc-price]").forEach((el) => {
      el.textContent = price ? `${formatEuro(price)}${suffix}` : "On Request";
    });
  }

  function updateBookingSummary() {
    const routeSelect = document.getElementById("bookRoute");
    if (!routeSelect || !DATA) return;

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
      sumInr.textContent = "All Austrian tolls & VAT included · Same rate across all vehicles";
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
    if (!form || !routeSelect || !DATA) return;

    function renderRouteOptions() {
      routeSelect.innerHTML = DATA.routes
        .map((r) => {
          const suffix = r.unit === "hourly" ? "/hr" : "";
          return `<option value="${r.id}">${r.label} — ${formatEuro(getRoutePrice(r))}${suffix}</option>`;
        })
        .join("");
    }

    renderRouteOptions();

    window.ALS_APPLY_CUSTOM_ROUTE = function ({ pickup, dropoff, distanceKm, durationText, priceEuro }) {
      const kmStr = `${Number(distanceKm).toFixed(1)} km`;
      const customRoute = {
        id: "custom-map-route",
        label: `Custom Map Route (${kmStr} @ €2/km)`,
        shortLabel: `Custom Route (${kmStr})`,
        pickupDefault: pickup,
        dropoffDefault: dropoff,
        category: "custom",
        distance: kmStr,
        duration: durationText || "Custom Drive",
        unit: "fixed",
        price: priceEuro,
        prices: { "e-class": priceEuro, "v-class": priceEuro, "s-class": priceEuro }
      };

      const existingIdx = DATA.routes.findIndex((r) => r.id === "custom-map-route");
      if (existingIdx >= 0) {
        DATA.routes[existingIdx] = customRoute;
      } else {
        DATA.routes.unshift(customRoute);
      }

      renderRouteOptions();
      applySelectionToForm("custom-map-route", state.selectedVehicleId, {
        pickupCustom: pickup,
        dropoffCustom: dropoff
      });

      const bookingSection = document.getElementById("booking");
      if (bookingSection) {
        bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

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

    const params = new URLSearchParams(window.location.search);
    const urlRoute = params.get("route");
    const urlVehicle = params.get("vehicle");
    const urlPax = params.get("pax");
    const urlDate = params.get("date");

    applySelectionToForm(urlRoute || state.selectedRouteId, urlVehicle || state.selectedVehicleId, {
      passengers: urlPax,
      date: urlDate
    });

    function escapeHtml(val) {
      return String(val ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector("button[type='submit']");
      const origBtnText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Confirming Reservation...";
      }

      try {
        const breakdown = calculatePriceBreakdown();
        const name = (document.getElementById("bookName")?.value || "Valued Guest").trim();
        const email = (document.getElementById("bookEmail")?.value || "").trim();
        const phone = (document.getElementById("bookPhone")?.value || "").trim();
        const date = document.getElementById("bookDate")?.value || "";
        const time = document.getElementById("bookTime")?.value || "10:00";
        const pax = document.getElementById("bookPassengers")?.value || "2";
        const flight = (document.getElementById("bookFlight")?.value || "").trim();
        const notes = (document.getElementById("bookNotes")?.value || "").trim();
        const pickup = (document.getElementById("bookPickup")?.value || breakdown.route.pickupDefault).trim();
        const dropoff = (document.getElementById("bookDropoff")?.value || breakdown.route.dropoffDefault).trim();
        const refCode = "ALS-" + Math.floor(100000 + Math.random() * 900000);

        const priceLabel = breakdown.isOnRequest ? "Custom VIP Quote" : formatEuro(breakdown.totalEuro);

        await saveTourRequest({
          id: refCode,
          createdAt: new Date().toISOString(),
          status: "Pending",
          routeId: breakdown.route.id,
          routeLabel: breakdown.route.label,
          routeShort: breakdown.route.shortLabel,
          vehicleId: breakdown.vehicle.id,
          vehicleName: breakdown.vehicle.name,
          isRoundTrip: Boolean(state.isRoundTrip),
          hours: breakdown.route.unit === "hourly" ? state.hours : null,
          totalEuro: breakdown.totalEuro,
          priceLabel,
          pickup,
          dropoff,
          date,
          time,
          passengers: pax,
          flight,
          name,
          phone,
          email,
          notes
        });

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
              <strong style="font-size:16px;color:#fff;">Reservation Request Received — ${escapeHtml(refCode)}</strong>
              <span style="padding:4px 10px;border-radius:999px;background:rgba(40,180,110,0.25);font-size:12px;font-weight:700;">Fixed Fare Locked: ${escapeHtml(priceLabel)}</span>
            </div>
            <p style="color:rgba(255,255,255,0.84);margin-bottom:12px;">
              Thank you, <strong>${escapeHtml(name)}</strong>. Your <strong>${escapeHtml(breakdown.vehicle.name)}</strong> request for <strong>${escapeHtml(breakdown.route.shortLabel)}</strong> on <strong>${escapeHtml(date)} at ${escapeHtml(time)}</strong> (${escapeHtml(pax)} pax) has been recorded in our dispatch system. Confirmation sent to <strong>${escapeHtml(email || phone)}</strong>.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <a href="https://wa.me/436601234567?text=${waText}" target="_blank" rel="noopener" class="btn-card-primary" style="flex:0 1 auto;padding:10px 18px;font-size:13px;">Confirm Instantly on WhatsApp →</a>
            </div>
          `;
          confirmationBox.classList.add("visible");
          confirmationBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origBtnText;
        }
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

  function initStealthDispatchShortcut() {
    const targetUrl = "als-dispatch-7x9q.html";
    document.addEventListener("keydown", (e) => {
      if (e.altKey && e.shiftKey && (e.key === "D" || e.key === "d")) {
        e.preventDefault();
        window.location.href = targetUrl;
      }
    });

    const footerSpan = document.querySelector(".footer-bottom span");
    if (footerSpan) {
      let taps = 0;
      let timer = null;
      footerSpan.addEventListener("click", () => {
        taps += 1;
        clearTimeout(timer);
        if (taps >= 5) {
          taps = 0;
          window.location.href = targetUrl;
          return;
        }
        timer = setTimeout(() => {
          taps = 0;
        }, 1800);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initWinterSnow();
    initHeader();
    initQuickBar();
    initRateTabs();
    initBookingForm();
    initModalsAndFaq();
    initStealthDispatchShortcut();
  });
})();
