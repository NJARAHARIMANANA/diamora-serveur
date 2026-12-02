const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// Esory aloha ny blokana taloha raha nisy olana, dia apetraho ny rafitra madio V4
app = app.replace(/\/\* DIAMORA_REAL_INTEGRATION_V3 \*\/[\s\S]*$/m, "").trim();

const v4 = `
/* DIAMORA_SEAT_BOOKING_CORE_V4 */
(function () {
  if (typeof window.__dmSelectedSeats === "undefined") window.__dmSelectedSeats = [];
  if (typeof window.__dmTargetPax === "undefined") window.__dmTargetPax = 1;
  if (typeof window.__dmActiveTripId === "undefined") window.__dmActiveTripId = null;

  function getDbRef() {
    try {
      if (typeof db !== "undefined" && db) {
        window.db = db;
        return db;
      }
    } catch (_) {}
    if (!window.db) window.db = { trips: [], parcels: [], accounts: [], user: null };
    return window.db;
  }

  function persistDb(d) {
    window.db = d;
    try { if (typeof db !== "undefined") db = d; } catch (_) {}
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
  }

  function refreshView(tripId) {
    try { if (typeof render === "function") render(); } catch (_) {}
    try { if (typeof window.render === "function") window.render(); } catch (_) {}
    if (tripId) {
      try { if (typeof openTrip === "function") openTrip(tripId); } catch (_) {}
      try { if (typeof window.openTrip === "function") window.openTrip(tripId); } catch (_) {}
    }
  }

  function openDialogBox(titleText, bodyHtml) {
    let dlg = document.getElementById("modal");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "modal";
      document.body.appendChild(dlg);
    }
    dlg.innerHTML =
      '<div class="modalhead" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #e2e8f0;">' +
      '<b>' + titleText + '</b>' +
      '<button type="button" class="close" data-close style="border:0;background:transparent;font-size:20px;cursor:pointer;">×</button>' +
      '</div>' +
      '<div class="modalbody" style="padding:16px;max-height:80vh;overflow:auto;">' + bodyHtml + '</div>';

    try {
      if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
      else dlg.setAttribute("open", "true");
    } catch (_) {
      dlg.setAttribute("open", "true");
    }

    dlg.querySelectorAll("[data-close], .close").forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        closeDialogBox();
      };
    });
    return dlg;
  }

  function closeDialogBox() {
    const dlg = document.getElementById("modal");
    if (!dlg) return;
    try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
    dlg.removeAttribute("open");
    dlg.classList.remove("open", "active", "show");
  }

  function minus20Min(timeStr) {
    const m = String(timeStr || "").trim().match(/^(\\d{1,2})[:h](\\d{2})$/i);
    if (!m) return "20 minitra alohan'ny ora hiangana";
    let mins = Number(m[1]) * 60 + Number(m[2]) - 20;
    if (mins < 0) mins += 1440;
    return String(Math.floor(mins / 60) % 24).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0");
  }

  function buildAutoMessage(trip) {
    const d = getDbRef();
    const coopName = (trip && (trip.coop || trip.cooperative)) || (d.user && d.user.coop) || "Koperativa";
    const depTime = minus20Min(trip && trip.time);
    return "faly miarahaba anao izay eo amin’ny " + coopName + " , aza tara ianao fa amin’ny " + depTime + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  }

  function findTripAndBooking(tripId, seatNum) {
    const d = getDbRef();
    const trips = Array.isArray(d.trips) ? d.trips : [];
    const t = trips.find((x) => String(x.id) === String(tripId || window.__dmActiveTripId)) || trips[0];
    if (!t) return { trip: null, booking: null };
    const b = (t.bookings || []).find(
      (x) => x.status !== "cancelled" && Array.isArray(x.seat) && x.seat.map(Number).includes(Number(seatNum))
    );
    return { trip: t, booking: b || null };
  }

  async function sendApi(url, opts) {
    if (typeof apiReq === "function") return await apiReq(url, opts);
    if (typeof window.apiReq === "function") return await window.apiReq(url, opts);
    const res = await fetch(url, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(opts && opts.headers ? opts.headers : {}) },
      ...opts
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || ("HTTP " + res.status));
    return json;
  }

  window.openNewBookingModal = function openNewBookingModal(tripId, preSeats) {
    const d = getDbRef();
    const t = (d.trips || []).find((x) => String(x.id) === String(tripId || window.__dmActiveTripId));
    if (!t) return;
    window.__dmActiveTripId = t.id;

    let seats = (Array.isArray(preSeats) && preSeats.length ? preSeats : window.__dmSelectedSeats)
      .map(Number).filter((n) => n > 0).sort((a, b) => a - b);
    if (!seats.length) seats = [1];
    window.__dmSelectedSeats = seats.slice();

    const paxCount = Math.max(Number(window.__dmTargetPax || seats.length), seats.length);
    const u = d.user || {};
    const defName = u.role === "passenger" ? (u.name || "") : "";
    const defPhone = u.role === "passenger" ? (u.phone || "") : "";
    const baseFare = Number(t.fare || 0);

    const html =
      '<form id="dm-new-booking-form" style="display:flex;flex-direction:column;gap:10px;">' +
      '<div style="background:#f8fafc;border:1px solid #cbd5e1;padding:10px;border-radius:8px;">' +
      'Seza voafidy: <b id="dm-nb-seats-text">' + seats.join(", ") + '</b> ' +
      '(<span id="dm-nb-seats-len">' + seats.length + '</span> / <span id="dm-nb-seats-need">' + paxCount + '</span>)' +
      '</div>' +
      '<div class="field"><label>Isan’ny mpandeha</label>' +
      '<input type="number" id="dm-nb-pax" min="1" max="' + (t.seats || 50) + '" value="' + paxCount + '" required></div>' +
      '<div class="field"><label>Anaran’ny mpandeha</label>' +
      '<input type="text" id="dm-nb-name" value="' + String(defName).replace(/"/g, "&quot;") + '" placeholder="Anarana" required></div>' +
      '<div class="field"><label>Laharana finday</label>' +
      '<input type="text" id="dm-nb-phone" value="' + String(defPhone).replace(/"/g, "&quot;") + '" placeholder="034 xx xxx xx" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-nb-stoptype">' +
      '<option value="directe">Directe (' + (t.to || "Farany") + ')</option>' +
      '<option value="tapadalana">Tapadalana</option>' +
      '</select></div>' +
      '<div class="field" id="dm-nb-stopplace-row" style="display:none;"><label>Toerana handehanany (Tapadalana)</label>' +
      '<input type="text" id="dm-nb-stopplace" placeholder="Toerana hialana eny an-dalana"></div>' +
      '<div class="field"><label>Sarandalana (Ar) — azo ovaina raha tapadalana</label>' +
      '<input type="number" id="dm-nb-fare" min="0" value="' + baseFare + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-nb-paymode">' +
      '<option value="voaloa">Efa voaloa</option>' +
      '<option value="PA">P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div class="field" id="dm-nb-paid-row"><label>Vola voaloa (Ar)</label>' +
      '<input type="number" id="dm-nb-paid" min="0" value="' + (u.role === "passenger" ? 0 : baseFare * seats.length) + '"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">' +
      '<button type="button" data-close style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;">Fermer</button>' +
      '<button type="submit" id="dm-nb-valider" style="padding:8px 16px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form>';

    openDialogBox("Famandrihan-toerana (" + (t.from || "") + " → " + (t.to || "") + ")", html);

    const paxEl = document.getElementById("dm-nb-pax");
    const needEl = document.getElementById("dm-nb-seats-need");
    const stopTypeEl = document.getElementById("dm-nb-stoptype");
    const stopRow = document.getElementById("dm-nb-stopplace-row");
    const fareEl = document.getElementById("dm-nb-fare");
    const payModeEl = document.getElementById("dm-nb-paymode");
    const paidRow = document.getElementById("dm-nb-paid-row");
    const paidEl = document.getElementById("dm-nb-paid");

    function syncPay() {
      const n = Math.max(1, window.__dmSelectedSeats.length);
      const f = Math.max(0, Number(fareEl.value || 0));
      if (payModeEl.value === "PA") {
        paidRow.style.display = "none";
        paidEl.value = "0";
      } else {
        paidRow.style.display = "block";
        if (u.role !== "passenger") paidEl.value = String(f * n);
      }
    }

    paxEl.onchange = paxEl.oninput = () => {
      const wanted = Math.max(1, Number(paxEl.value || 1));
      window.__dmTargetPax = wanted;
      needEl.textContent = String(wanted);
      if (wanted > window.__dmSelectedSeats.length) {
        closeDialogBox();
        if (typeof toast === "function") {
          toast("Safidio eo amin'ny seza ny toerana " + (wanted - window.__dmSelectedSeats.length) + " ambiny.");
        }
      } else {
        window.__dmSelectedSeats = window.__dmSelectedSeats.slice(0, wanted);
        document.getElementById("dm-nb-seats-text").textContent = window.__dmSelectedSeats.join(", ");
        document.getElementById("dm-nb-seats-len").textContent = String(window.__dmSelectedSeats.length);
        syncPay();
      }
    };

    stopTypeEl.onchange = () => {
      stopRow.style.display = stopTypeEl.value === "tapadalana" ? "block" : "none";
    };
    fareEl.oninput = syncPay;
    payModeEl.onchange = syncPay;
    syncPay();

    document.getElementById("dm-new-booking-form").onsubmit = async (ev) => {
      ev.preventDefault();
      const wanted = Math.max(1, Number(paxEl.value || 1));
      const chosen = window.__dmSelectedSeats.slice().sort((a, b) => a - b);
      if (chosen.length < wanted) {
        window.__dmTargetPax = wanted;
        closeDialogBox();
        if (typeof toast === "function") toast("Mbola misy seza " + (wanted - chosen.length) + " tsy maintsy fidina.");
        return;
      }

      const payload = {
        name: document.getElementById("dm-nb-name").value.trim(),
        phone: document.getElementById("dm-nb-phone").value.trim(),
        seat: chosen,
        stopType: stopTypeEl.value,
        stopPlace: stopTypeEl.value === "tapadalana" ? document.getElementById("dm-nb-stopplace").value.trim() : "",
        customFare: Math.max(0, Number(fareEl.value || 0)),
        payMode: payModeEl.value,
        paid: payModeEl.value === "PA" ? 0 : Math.max(0, Number(paidEl.value || 0))
      };

      try {
        if (u && u.remote) {
          const resp = await sendApi("/api/trips/" + encodeURIComponent(t.id) + "/bookings", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          if (resp && resp.trip) {
            const idx = d.trips.findIndex((x) => x.id === t.id);
            if (idx >= 0) d.trips[idx] = resp.trip;
          }
        } else {
          t.bookings = t.bookings || [];
          t.bookings.push({
            id: "R" + Date.now(),
            ...payload,
            count: chosen.length,
            status: u.role === "passenger" ? "pending" : "confirmed",
            createdAt: new Date().toISOString()
          });
        }
        persistDb(d);
        window.__dmSelectedSeats = [];
        window.__dmTargetPax = 1;
        closeDialogBox();
        if (typeof toast === "function") toast("Voatahiry ny famandrihan-toerana.");
        refreshView(t.id);
      } catch (err) {
        if (typeof toast === "function") toast(err.message || "Tsy tontosa ny famandrihana.");
      }
    };
  };

  window.openOccupiedSeatModal = function openOccupiedSeatModal(seatNum, tripId) {
    const { trip: t, booking: b } = findTripAndBooking(tripId, seatNum);
    if (!t || !b) return;
    window.__dmActiveTripId = t.id;
    const d = getDbRef();
    const u = d.user || {};

    const cleanTel = String(b.phone || "").replace(/[^+\\d]/g, "");
    const autoMsg = buildAutoMessage(t);
    const fareVal = b.customFare != null ? b.customFare : (b.paid || t.fare || 0);

    const html =
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
      '<div style="background:#f8fafc;border:1px solid #cbd5e1;padding:10px;border-radius:8px;">' +
      '<div><b>Seza #' + b.seat.join(", ") + '</b> · Sata: <b>' + (b.status === "confirmed" ? "Voamarina" : "Miandry") + '</b></div>' +
      '<div>Anarana: <b>' + (b.name || "-") + '</b></div>' +
      '<div>Finday: <b>' + (b.phone || "-") + '</b></div>' +
      '<div>Fialana: <b>' + (b.stopType || "directe") + '</b> ' + (b.stopPlace ? "(" + b.stopPlace + ")" : "") + '</div>' +
      '<div>Fandoavana: <b>' + (b.payMode === "PA" ? "P.A. (Tonga any vao mandoa)" : "Voaloa (" + (b.paid || 0) + " Ar)") + '</b> · Sarandalana: <b>' + fareVal + ' Ar</b></div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
      '<a href="tel:' + cleanTel + '" style="padding:8px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;">📞 Antso</a>' +
      '<a href="sms:' + cleanTel + '" style="padding:8px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;">💬 Message</a>' +
      '<a href="sms:' + cleanTel + '?body=' + encodeURIComponent(autoMsg) + '" style="padding:8px 12px;border-radius:8px;background:#0f766e;color:#fff;text-decoration:none;font-weight:700;">⚡ Message automatique</a>' +
      '<button type="button" id="dm-occ-edit-btn" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:700;cursor:pointer;">✏️ Modifier</button>' +
      (b.status !== "confirmed"
        ? '<button type="button" id="dm-occ-confirm-btn" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:700;cursor:pointer;">✅ Confirmer</button>'
        : '') +
      '</div>' +
      '<div style="font-size:12px;background:#f1f5f9;padding:8px;border-radius:8px;"><b>Message automatique:</b> ' + autoMsg + '</div>' +
      '<form id="dm-occ-edit-form" style="display:none;flex-direction:column;gap:8px;border-top:1px solid #e2e8f0;padding-top:10px;">' +
      '<div class="field"><label>Anarana</label><input id="dm-oc-name" value="' + String(b.name || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Finday</label><input id="dm-oc-phone" value="' + String(b.phone || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-oc-stoptype">' +
      '<option value="directe" ' + (b.stopType !== "tapadalana" ? "selected" : "") + '>Directe</option>' +
      '<option value="tapadalana" ' + (b.stopType === "tapadalana" ? "selected" : "") + '>Tapadalana</option>' +
      '</select></div>' +
      '<div class="field"><label>Toerana hialana (Tapadalana)</label><input id="dm-oc-stopplace" value="' + String(b.stopPlace || "").replace(/"/g, "&quot;") + '"></div>' +
      '<div class="field"><label>Sarandalana (Ar)</label><input type="number" id="dm-oc-fare" value="' + fareVal + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-oc-paymode">' +
      '<option value="voaloa" ' + (b.payMode !== "PA" ? "selected" : "") + '>Voaloa</option>' +
      '<option value="PA" ' + (b.payMode === "PA" ? "selected" : "") + '>P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
      '<button type="submit" id="dm-oc-save-btn" style="padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form></div>';

    openDialogBox("Mombamomba ny mpandeha — Seza #" + seatNum, html);

    const editBtn = document.getElementById("dm-occ-edit-btn");
    const editForm = document.getElementById("dm-occ-edit-form");
    if (editBtn && editForm) {
      editBtn.onclick = () => {
        editForm.style.display = editForm.style.display === "none" ? "flex" : "none";
      };
    }

    const confirmBtn = document.getElementById("dm-occ-confirm-btn");
    if (confirmBtn) {
      confirmBtn.onclick = async () => {
        try {
          if (u && u.remote) {
            const resp = await sendApi("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              body: JSON.stringify({ status: "confirmed" })
            });
            if (resp && resp.trip) {
              const idx = d.trips.findIndex((x) => x.id === t.id);
              if (idx >= 0) d.trips[idx] = resp.trip;
            }
          } else {
            b.status = "confirmed";
            b.confirmedAt = new Date().toISOString();
          }
          persistDb(d);
          if (typeof toast === "function") toast("Voamarina ny mpandeha.");
          window.openOccupiedSeatModal(seatNum, t.id);
          refreshView(t.id);
        } catch (err) {
          if (typeof toast === "function") toast(err.message || "Tsy tontosa ny confirmation.");
        }
      };
    }

    if (editForm) {
      editForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const pm = document.getElementById("dm-oc-paymode").value;
        const fv = Math.max(0, Number(document.getElementById("dm-oc-fare").value || 0));
        const upd = {
          name: document.getElementById("dm-oc-name").value.trim(),
          phone: document.getElementById("dm-oc-phone").value.trim(),
          stopType: document.getElementById("dm-oc-stoptype").value,
          stopPlace: document.getElementById("dm-oc-stopplace").value.trim(),
          customFare: fv,
          payMode: pm,
          paid: pm === "PA" ? 0 : fv * (Array.isArray(b.seat) ? b.seat.length : 1)
        };
        try {
          if (u && u.remote) {
            const resp = await sendApi("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              body: JSON.stringify(upd)
            });
            if (resp && resp.trip) {
              const idx = d.trips.findIndex((x) => x.id === t.id);
              if (idx >= 0) d.trips[idx] = resp.trip;
            }
          } else {
            Object.assign(b, upd);
          }
          persistDb(d);
          if (typeof toast === "function") toast("Voatahiry ny fanovana mpandeha.");
          window.openOccupiedSeatModal(seatNum, t.id);
          refreshView(t.id);
        } catch (err) {
          if (typeof toast === "function") toast(err.message || "Tsy tontosa ny fanovana.");
        }
      };
    }
  };

  // Event delegation ho an'ny seza rehetra eo amin'ny pejy
  document.addEventListener("click", function (ev) {
    const target = ev.target && ev.target.closest ? ev.target.closest("[data-occupied], [data-seat], .seat") : null;
    if (!target) return;

    const tripId =
      target.getAttribute("data-trip") ||
      (target.closest("[data-trip]") && target.closest("[data-trip]").getAttribute("data-trip")) ||
      window.__dmActiveTripId;

    const occAttr = target.getAttribute("data-occupied");
    const isOccupied =
      (occAttr !== null && occAttr !== "") ||
      target.classList.contains("occupied") ||
      target.classList.contains("taken") ||
      target.disabled;

    const seatNum = Number(
      occAttr ||
      target.getAttribute("data-seat") ||
      target.getAttribute("data-seat-num") ||
      (target.textContent || "").replace(/[^\\d]/g, "")
    );
    if (!seatNum || Number.isNaN(seatNum)) return;

    ev.preventDefault();
    ev.stopPropagation();

    if (isOccupied) {
      window.openOccupiedSeatModal(seatNum, tripId);
      return;
    }

    // Seza malalaka: ampiana na esorina ao amin'ny __dmSelectedSeats
    const pos = window.__dmSelectedSeats.indexOf(seatNum);
    if (pos >= 0) {
      window.__dmSelectedSeats.splice(pos, 1);
      target.classList.remove("selected", "active", "picked");
    } else {
      window.__dmSelectedSeats.push(seatNum);
      target.classList.add("selected", "active", "picked");
    }

    const need = Number(window.__dmTargetPax || 1);
    if (window.__dmSelectedSeats.length >= need) {
      window.openNewBookingModal(tripId, window.__dmSelectedSeats);
    } else if (typeof toast === "function") {
      toast("Seza " + seatNum + " voafidy (" + window.__dmSelectedSeats.length + "/" + need + ").");
    }
  }, true);

  // Mitahiry ny tripId rehefa manokatra trip ny openTrip taloha
  document.addEventListener("click", function (ev) {
    const tripEl = ev.target && ev.target.closest ? ev.target.closest("[data-open-trip], [data-trip]") : null;
    if (tripEl) {
      const tid = tripEl.getAttribute("data-open-trip") || tripEl.getAttribute("data-trip");
      if (tid) window.__dmActiveTripId = tid;
    }
  }, true);
})();
`;

app = app + "\n" + v4;
fs.writeFileSync("app.js", app, "utf8");

// Havaozy ny cache version ao amin'ny sw.js sy ny lahatahiry www/
if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'diamora-v" + Date.now() + "'");
  fs.writeFileSync("sw.js", sw, "utf8");
}

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}

console.log("Voapetraka ny DIAMORA_SEAT_BOOKING_CORE_V4 ary voavao ny www/.");
