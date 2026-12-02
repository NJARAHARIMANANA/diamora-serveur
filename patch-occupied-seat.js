const fs = require("fs");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_OCCUPIED_SEAT_INFO_V21 \*\/[\s\S]*$/m, "").trim();

const v21 = `
/* DIAMORA_OCCUPIED_SEAT_INFO_V21 */
(function () {
  function getDbSafe() {
    try { if (typeof db !== "undefined" && db) return db; } catch (_) {}
    return window.db || { trips: [] };
  }

  function extractSeatNumber(el) {
    if (!el) return NaN;
    for (const attr of ["data-seat", "data-seat-number", "data-seat-no", "data-num", "data-occupied"]) {
      const v = el.getAttribute(attr);
      if (v !== null && v !== "") {
        const m = String(v).match(/\d+/);
        if (m) return Number(m[0]);
      }
    }
    const txt = String(el.textContent || "").trim().split(/\s+/)[0] || "";
    const m2 = txt.match(/\d+/);
    return m2 ? Number(m2[0]) : NaN;
  }

  function findBookingForSeat(seatNum) {
    const d = getDbSafe();
    const trips = Array.isArray(d.trips) ? d.trips : [];
    const targetTripId = window.__dmTrip || window.__dmTripId || null;

    const orderedTrips = targetTripId
      ? [...trips.filter((t) => String(t.id) === String(targetTripId)), ...trips.filter((t) => String(t.id) !== String(targetTripId))]
      : trips;

    for (const trip of orderedTrips) {
      const bookings = Array.isArray(trip.bookings) ? trip.bookings : [];
      for (const b of bookings) {
        const seats = Array.isArray(b.seats)
          ? b.seats.map(Number)
          : String(b.seat || b.seats || "")
              .split(/[,\s]+/)
              .map((s) => Number(String(s).replace(/\D+/g, "")))
              .filter(Boolean);
        if (seats.includes(Number(seatNum))) {
          return { booking: b, trip };
        }
      }
    }
    return { booking: null, trip: orderedTrips[0] || null };
  }

  function sanitizePhone(raw) {
    return String(raw || "").replace(/[^+\d]/g, "");
  }

  function showOccupiedSeatCard(seatNum, seatEl) {
    const { booking, trip } = findBookingForSeat(seatNum);
    const name =
      (booking && (booking.name || booking.passengerName || booking.fullname || booking.client)) ||
      seatEl.getAttribute("data-passenger") ||
      seatEl.getAttribute("data-name") ||
      "Mpandeha";
    const rawPhone =
      (booking && (booking.phone || booking.tel || booking.mobile)) ||
      seatEl.getAttribute("data-phone") ||
      "";
    const phone = sanitizePhone(rawPhone);
    const stopType = booking && booking.stopType ? booking.stopType : "directe";
    const stopPlace = booking && booking.stopPlace ? booking.stopPlace : (trip && trip.to ? trip.to : "");
    const payMode = booking && booking.payMode ? booking.payMode : (Number(booking && booking.paid) > 0 ? "voaloa" : "PA");
    const fare = booking && (booking.customFare || booking.fare || booking.paid) ? (booking.customFare || booking.fare || booking.paid) : "";

    let panel = document.getElementById("dm-occupied-seat-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "dm-occupied-seat-panel";
      panel.className = "occupied-seat-info seat-detail-card";
      panel.style.cssText =
        "position:fixed;left:12px;right:12px;bottom:16px;z-index:9999;max-width:460px;margin:0 auto;" +
        "background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:14px;padding:14px;" +
        "box-shadow:0 12px 30px rgba(15,23,42,.22);";
      document.body.appendChild(panel);
    }

    const cleanPhoneText = phone || "Tsy voarakitra ny laharana";
    const callHref = phone ? "tel:" + phone : "";
    const smsHref = phone ? "sms:" + phone + "?body=" + encodeURIComponent("Bonjour " + name + " (Seza " + seatNum + ")") : "";

    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
        '<strong style="font-size:15px;">Seza faha-' + seatNum + ' — ' + String(name).replace(/</g, "&lt;") + '</strong>' +
        '<button type="button" id="dm-close-occ-panel" style="border:0;background:#f1f5f9;color:#0f172a;border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer;">X</button>' +
      '</div>' +
      '<div style="font-size:13px;line-height:1.5;color:#334155;margin-bottom:10px;">' +
        '<div><strong>Finday:</strong> ' + cleanPhoneText + '</div>' +
        '<div><strong>Dia / Fialana:</strong> ' + String(stopType).replace(/</g, "&lt;") + (stopPlace ? " (" + String(stopPlace).replace(/</g, "&lt;") + ")" : "") + '</div>' +
        '<div><strong>Fandoavam-bola:</strong> ' + String(payMode).replace(/</g, "&lt;") + (fare !== "" ? " — " + fare + " Ar" : "") + '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        (phone
          ? '<a href="' + callHref + '" style="flex:1;text-align:center;text-decoration:none;padding:9px 12px;border-radius:10px;background:#16a34a;color:#fff;font-weight:700;">Miantso (Appel)</a>' +
            '<a href="' + smsHref + '" style="flex:1;text-align:center;text-decoration:none;padding:9px 12px;border-radius:10px;background:#0284c7;color:#fff;font-weight:700;">Message</a>'
          : '<span style="font-size:12px;color:#64748b;">Ampidiro aloha ny laharana finday hahafahana miantso na mandefa message.</span>') +
      '</div>';

    panel.style.display = "block";
    panel.querySelectorAll("a, button").forEach((el) => { el.style.display = el.tagName === "A" ? "inline-block" : el.style.display; });

    const closeBtn = document.getElementById("dm-close-occ-panel");
    if (closeBtn) {
      closeBtn.onclick = () => { panel.style.display = "none"; };
    }
  }

  document.addEventListener(
    "click",
    (ev) => {
      if (window.__dmNeedExtra) return;
      const seatEl = ev.target && ev.target.closest ? ev.target.closest(".seat, [data-seat], [data-seat-number], [data-occupied], .seza") : null;
      if (!seatEl || seatEl.classList.contains("driver")) return;

      const isOccupied =
        seatEl.classList.contains("occupied") ||
        seatEl.classList.contains("taken") ||
        seatEl.classList.contains("booked") ||
        seatEl.getAttribute("data-occupied") === "true" ||
        seatEl.getAttribute("data-status") === "occupied" ||
        seatEl.getAttribute("data-status") === "taken" ||
        (seatEl.getAttribute("data-occupied") !== null && seatEl.getAttribute("data-occupied") !== "");

      if (!isOccupied) return;

      const seatNum = extractSeatNumber(seatEl);
      if (!Number.isNaN(seatNum) && seatNum > 0) {
        showOccupiedSeatCard(seatNum, seatEl);
      }
    },
    true
  );
})();
`;

fs.writeFileSync("app.js", app + "\n" + v21.trim() + "\n", "utf8");
console.log("OK_OCCUPIED_SEAT_CALL_SMS_V21");
