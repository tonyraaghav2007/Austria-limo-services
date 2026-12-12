/**
 * Austria Limo Service - Interactive Custom Route Map (€2 / km)
 */
(function () {
  const RATE_PER_KM = 2;

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDuration(seconds) {
    const totalMins = Math.max(1, Math.round(seconds / 60));
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs === 0) return `~${mins} min`;
    if (mins === 0) return `~${hrs} hr`;
    return `~${hrs} hr ${mins} min`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function geocodeSearch(query) {
    const url =
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1` +
      `&countrycodes=at,de,cz,sk,hu,ch,it,si&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("Geocoding failed");
    return res.json();
  }

  async function reverseGeocode(lat, lng) {
    try {
      const url =
        `https://nominatim.openstreetmap.org/reverse?format=json&zoom=16` +
        `&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("Reverse geocoding failed");
      const json = await res.json();
      if (json && json.display_name) {
        return json.display_name.split(",").slice(0, 3).join(",").trim();
      }
    } catch (_) {}
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }

  async function fetchDrivingRoute(pickup, dropoff) {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}` +
      `?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Routing failed");
    const json = await res.json();
    const route = json && json.routes && json.routes[0];
    if (!route || typeof route.distance !== "number") {
      throw new Error("No driving route returned");
    }
    const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    return {
      distanceKm: route.distance / 1000,
      durationSec: route.duration || (route.distance / 1000 / 70) * 3600,
      coords,
      isRoadRoute: true
    };
  }

  function initCustomMap() {
    const mapEl = document.getElementById("customRouteMap");
    if (!mapEl || typeof window.L === "undefined") return;

    const pickupInput = document.getElementById("mapPickupInput");
    const dropoffInput = document.getElementById("mapDropoffInput");
    const pickupSug = document.getElementById("mapPickupSuggestions");
    const dropoffSug = document.getElementById("mapDropoffSuggestions");
    const findPickupBtn = document.getElementById("mapFindPickupBtn");
    const findDropoffBtn = document.getElementById("mapFindDropoffBtn");
    const modePickupBtn = document.getElementById("mapModePickup");
    const modeDropoffBtn = document.getElementById("mapModeDropoff");
    const swapBtn = document.getElementById("mapSwapBtn");
    const clearBtn = document.getElementById("mapClearBtn");
    const distEl = document.getElementById("mapDistanceVal");
    const durEl = document.getElementById("mapDurationVal");
    const priceEl = document.getElementById("mapPriceVal");
    const noteEl = document.getElementById("mapStatusNote");
    const hintEl = document.getElementById("mapHintPill");
    const bookBtn = document.getElementById("mapBookRouteBtn");

    const map = L.map(mapEl, {
      center: [47.75, 14.55],
      zoom: 7,
      scrollWheelZoom: false
    });

    const cartoDark = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      subdomains: "abcd",
      maxZoom: 19
    });
    cartoDark.addTo(map);

    const state = {
      mode: "pickup", // 'pickup' | 'dropoff'
      pickup: null, // { lat, lng, label }
      dropoff: null,
      pickupMarker: null,
      dropoffMarker: null,
      routeLine: null,
      lastQuote: null,
      routeRequestId: 0
    };

    function createPinIcon(kind) {
      return L.divIcon({
        className: "",
        html: `<div class="als-map-marker ${kind}"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
    }

    function setMode(mode) {
      state.mode = mode;
      if (modePickupBtn) modePickupBtn.classList.toggle("active", mode === "pickup");
      if (modeDropoffBtn) modeDropoffBtn.classList.toggle("active", mode === "dropoff");
      if (hintEl) {
        hintEl.textContent =
          mode === "pickup"
            ? "Click map to place Pickup pin · Drag markers anytime to adjust"
            : "Click map to place Drop-off pin · Drag markers anytime to adjust";
      }
    }

    function resetQuoteUi(message) {
      state.lastQuote = null;
      if (distEl) distEl.textContent = "— km";
      if (durEl) durEl.textContent = "—";
      if (priceEl) priceEl.textContent = "€0";
      if (noteEl) {
        noteEl.textContent =
          message || "Click anywhere on the map or search two locations to calculate your €2/km fare.";
      }
      if (bookBtn) bookBtn.disabled = true;
    }

    async function recalculateRoute() {
      const reqId = ++state.routeRequestId;
      if (state.routeLine) {
        map.removeLayer(state.routeLine);
        state.routeLine = null;
      }

      if (!state.pickup || !state.dropoff) {
        resetQuoteUi(
          state.pickup
            ? "Now select your Drop-off location on the map or search above."
            : "Click anywhere on the map or search two locations to calculate your €2/km fare."
        );
        return;
      }

      if (noteEl) noteEl.textContent = "Calculating driving route and €2/km fare...";
      if (bookBtn) bookBtn.disabled = true;

      let routeInfo;
      try {
        routeInfo = await fetchDrivingRoute(state.pickup, state.dropoff);
      } catch (_) {
        const straightKm = haversineKm(
          state.pickup.lat,
          state.pickup.lng,
          state.dropoff.lat,
          state.dropoff.lng
        );
        const estKm = Math.max(1, straightKm * 1.25);
        routeInfo = {
          distanceKm: estKm,
          durationSec: (estKm / 70) * 3600,
          coords: [
            [state.pickup.lat, state.pickup.lng],
            [state.dropoff.lat, state.dropoff.lng]
          ],
          isRoadRoute: false
        };
      }

      if (reqId !== state.routeRequestId) return;

      const distanceKm = Math.max(0.5, routeInfo.distanceKm);
      const priceEuro = Math.max(2, Math.round(distanceKm * RATE_PER_KM));
      const durationText = formatDuration(routeInfo.durationSec);

      state.routeLine = L.polyline(routeInfo.coords, {
        color: "#d94148",
        weight: 4.5,
        opacity: 0.92,
        dashArray: routeInfo.isRoadRoute ? null : "8 8"
      }).addTo(map);

      map.fitBounds(state.routeLine.getBounds(), { padding: [46, 46] });

      state.lastQuote = {
        pickup: state.pickup.label,
        dropoff: state.dropoff.label,
        distanceKm,
        durationText,
        priceEuro
      };

      if (distEl) distEl.textContent = `${distanceKm.toFixed(1)} km`;
      if (durEl) durEl.textContent = durationText;
      if (priceEl) priceEl.textContent = `€${priceEuro.toLocaleString("en-US")}`;
      if (noteEl) {
        noteEl.textContent = routeInfo.isRoadRoute
          ? `${distanceKm.toFixed(1)} km driving route × €2/km · Tolls & VAT included`
          : `${distanceKm.toFixed(1)} km estimated road distance × €2/km · Tolls & VAT included`;
      }
      if (bookBtn) bookBtn.disabled = false;
    }

    function setPin(kind, lat, lng, label, autoAdvance) {
      const isPickup = kind === "pickup";
      const point = { lat, lng, label };

      if (isPickup) {
        state.pickup = point;
        if (pickupInput) pickupInput.value = label;
        if (state.pickupMarker) map.removeLayer(state.pickupMarker);
        state.pickupMarker = L.marker([lat, lng], {
          icon: createPinIcon("pickup"),
          draggable: true
        })
          .addTo(map)
          .bindPopup(`<strong>Pickup:</strong> ${escapeHtml(label)}`);

        state.pickupMarker.on("dragend", async (ev) => {
          const pos = ev.target.getLatLng();
          const addr = await reverseGeocode(pos.lat, pos.lng);
          state.pickup = { lat: pos.lat, lng: pos.lng, label: addr };
          if (pickupInput) pickupInput.value = addr;
          ev.target.setPopupContent(`<strong>Pickup:</strong> ${escapeHtml(addr)}`);
          recalculateRoute();
        });
      } else {
        state.dropoff = point;
        if (dropoffInput) dropoffInput.value = label;
        if (state.dropoffMarker) map.removeLayer(state.dropoffMarker);
        state.dropoffMarker = L.marker([lat, lng], {
          icon: createPinIcon("dropoff"),
          draggable: true
        })
          .addTo(map)
          .bindPopup(`<strong>Drop-off:</strong> ${escapeHtml(label)}`);

        state.dropoffMarker.on("dragend", async (ev) => {
          const pos = ev.target.getLatLng();
          const addr = await reverseGeocode(pos.lat, pos.lng);
          state.dropoff = { lat: pos.lat, lng: pos.lng, label: addr };
          if (dropoffInput) dropoffInput.value = addr;
          ev.target.setPopupContent(`<strong>Drop-off:</strong> ${escapeHtml(addr)}`);
          recalculateRoute();
        });
      }

      if (autoAdvance && isPickup && !state.dropoff) {
        setMode("dropoff");
      }

      if (!state.pickup || !state.dropoff) {
        map.setView([lat, lng], Math.max(map.getZoom(), 9));
      }

      recalculateRoute();
    }

    map.on("click", async (e) => {
      const activeKind = state.mode;
      const tempLabel = `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`;
      setPin(activeKind, e.latlng.lat, e.latlng.lng, tempLabel, true);

      const resolved = await reverseGeocode(e.latlng.lat, e.latlng.lng);
      if (activeKind === "pickup" && state.pickup && state.pickup.lat === e.latlng.lat) {
        state.pickup.label = resolved;
        if (pickupInput) pickupInput.value = resolved;
        if (state.pickupMarker) {
          state.pickupMarker.setPopupContent(`<strong>Pickup:</strong> ${escapeHtml(resolved)}`);
        }
        if (state.lastQuote) state.lastQuote.pickup = resolved;
      } else if (activeKind === "dropoff" && state.dropoff && state.dropoff.lat === e.latlng.lat) {
        state.dropoff.label = resolved;
        if (dropoffInput) dropoffInput.value = resolved;
        if (state.dropoffMarker) {
          state.dropoffMarker.setPopupContent(`<strong>Drop-off:</strong> ${escapeHtml(resolved)}`);
        }
        if (state.lastQuote) state.lastQuote.dropoff = resolved;
      }
    });

    async function handleAddressFind(kind, inputEl, sugEl) {
      const q = (inputEl ? inputEl.value : "").trim();
      if (!q || !sugEl) return;
      sugEl.innerHTML = `<div class="map-suggestion-item" style="opacity:.7;">Searching locations...</div>`;
      sugEl.classList.add("open");

      try {
        const results = await geocodeSearch(q);
        if (!results.length) {
          sugEl.innerHTML = `<div class="map-suggestion-item" style="opacity:.7;">No matching places found. Try clicking the map directly.</div>`;
          return;
        }
        sugEl.innerHTML = results
          .map(
            (item, idx) =>
              `<button type="button" class="map-suggestion-item" data-idx="${idx}">${escapeHtml(item.display_name)}</button>`
          )
          .join("");

        sugEl.querySelectorAll("[data-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const picked = results[Number(btn.dataset.idx)];
            const shortName = picked.display_name.split(",").slice(0, 3).join(",").trim();
            sugEl.classList.remove("open");
            setPin(kind, Number(picked.lat), Number(picked.lon), shortName, true);
          });
        });
      } catch (_) {
        sugEl.innerHTML = `<div class="map-suggestion-item" style="opacity:.7;">Lookup unavailable. Click directly on the map to set your pin.</div>`;
      }
    }

    if (findPickupBtn && pickupInput) {
      findPickupBtn.addEventListener("click", () => handleAddressFind("pickup", pickupInput, pickupSug));
      pickupInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAddressFind("pickup", pickupInput, pickupSug);
        }
      });
    }

    if (findDropoffBtn && dropoffInput) {
      findDropoffBtn.addEventListener("click", () => handleAddressFind("dropoff", dropoffInput, dropoffSug));
      dropoffInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAddressFind("dropoff", dropoffInput, dropoffSug);
        }
      });
    }

    document.addEventListener("click", (e) => {
      if (pickupSug && !pickupSug.contains(e.target) && e.target !== pickupInput && e.target !== findPickupBtn) {
        pickupSug.classList.remove("open");
      }
      if (dropoffSug && !dropoffSug.contains(e.target) && e.target !== dropoffInput && e.target !== findDropoffBtn) {
        dropoffSug.classList.remove("open");
      }
    });

    if (modePickupBtn) modePickupBtn.addEventListener("click", () => setMode("pickup"));
    if (modeDropoffBtn) modeDropoffBtn.addEventListener("click", () => setMode("dropoff"));

    document.querySelectorAll(".map-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const lat = Number(chip.dataset.lat);
        const lng = Number(chip.dataset.lng);
        const label = chip.dataset.label || chip.textContent.trim();
        setPin(state.mode, lat, lng, label, true);
      });
    });

    if (swapBtn) {
      swapBtn.addEventListener("click", () => {
        if (!state.pickup && !state.dropoff) return;
        const oldP = state.pickup;
        const oldD = state.dropoff;
        if (state.pickupMarker) map.removeLayer(state.pickupMarker);
        if (state.dropoffMarker) map.removeLayer(state.dropoffMarker);
        state.pickup = null;
        state.dropoff = null;
        state.pickupMarker = null;
        state.dropoffMarker = null;
        if (pickupInput) pickupInput.value = "";
        if (dropoffInput) dropoffInput.value = "";
        if (oldD) setPin("pickup", oldD.lat, oldD.lng, oldD.label, false);
        if (oldP) setPin("dropoff", oldP.lat, oldP.lng, oldP.label, false);
        recalculateRoute();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (state.pickupMarker) map.removeLayer(state.pickupMarker);
        if (state.dropoffMarker) map.removeLayer(state.dropoffMarker);
        if (state.routeLine) map.removeLayer(state.routeLine);
        state.pickup = null;
        state.dropoff = null;
        state.pickupMarker = null;
        state.dropoffMarker = null;
        state.routeLine = null;
        if (pickupInput) pickupInput.value = "";
        if (dropoffInput) dropoffInput.value = "";
        if (pickupSug) pickupSug.classList.remove("open");
        if (dropoffSug) dropoffSug.classList.remove("open");
        setMode("pickup");
        map.setView([47.75, 14.55], 7);
        resetQuoteUi();
      });
    }

    if (bookBtn) {
      bookBtn.addEventListener("click", () => {
        if (!state.lastQuote) return;
        if (typeof window.ALS_APPLY_CUSTOM_ROUTE === "function") {
          window.ALS_APPLY_CUSTOM_ROUTE(state.lastQuote);
        }
      });
    }

    window.setTimeout(() => map.invalidateSize(), 250);
    window.addEventListener("resize", () => map.invalidateSize(), { passive: true });
  }

  document.addEventListener("DOMContentLoaded", initCustomMap);
})();
