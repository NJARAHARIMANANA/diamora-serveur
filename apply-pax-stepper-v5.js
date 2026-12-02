const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// Esory ny V4 teo aloha mba tsy hifandona, ary apetraho ny fanovana manokana araka ny nangatahina
app = app.replace(/\/\* DIAMORA_SEAT_BOOKING_CORE_V4 \*\/[\s\S]*$/m, "").trim();

const patch = `
/* DIAMORA_PAX_STEPPER_MODAL_V5 */
(function () {
  if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
  if (typeof window.__dmPaxCount !== "number") window.__dmPaxCount = 1;
  if (typeof window.__dmAwaitingExtraSeats !== "boolean") window.__dmAwaitingExtraSeats = false;
  if (typeof window.__dmTripId === "undefined") window.__dmTripId = null;

  function getDb() {
    try {
      if (typeof db !== "undefined" && db) {
        window.db = db;
        return db;
      }
    } catch (_) {}
    if (!window.db) window.db = { trips: [], parcels: [], accounts: [], user: null };
    return window.db;
  }

  function saveDb(d) {
    window.db = d;
    try { if (typeof db !== "undefined") db = d; } catch (_) {}
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
  }

  function refreshTrip(tripId) {
    try { if (typeof render === "function") render(); } catch (_) {}
    try { if (typeof window.render === "function") window.render(); } catch (_) {}
    if (tripId) {
      try { if (typeof openTrip === "function") openTrip(tripId); } catch (_) {}
      try { if (typeof window.openTrip === "function") window.openTrip(tripId); } catch (_) {}
    }
  }

  function showModalBox(title, bodyHtml) {
    let dlg = document.getElementById("modal");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "modal";
      document.body.appendChild(dlg);
    }
    dlg.innerHTML =
      '<div class="modalhead" style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #e2e8f0;">' +
      '<b>' + title + '</b>' +
      '<button type="button" class="close" data-close style="border:0;background:transparent;font-size:20px;cursor:pointer;">×</button>' +
      '</div>' +
      '<div class="modalbody" style="padding:16px;max-height:80vh;overflow:auto;">' + bodyHtml + '</div>';

    try {
      if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
      else dlg.setAttribute("open", "true");
    } catch (_) {
      dlg.setAttribute("open", "true");
    }

    dlg.querySelectorAll("[data-close], .close").forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        hideModalBox();
      };
    });
  }

  function hideModalBox() {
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

  function autoSmsText(trip) {
    const d = getDb();
    const coop = (trip && (trip.coop || trip.cooperative)) || (d.user && d.user.coop) || "Koperativa";
    const dep = minus20Min(trip && trip.time);
    return "faly miarahaba anao izay eo amin’ny " + coop + " , aza tara ianao fa amin’ny " + dep + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  }

  window.openBookingWindow = function openBookingWindow(tripId, seatList) {
    const d = getDb();
    const t = (d.trips || []).find((x) => String(x.id) === String(tripId || window.__dmTripId));
    if (!t) return;
    window.__dmTripId = t.id;

    if (Array.isArray(seatList) && seatList.length) {
      window.__dmSeats = seatList.map(Number).filter((n) => n > 0).sort((a, b) => a - b);
    }

    // Ny isan'ny mpandeha dia tsy mampiakatra hoazy araka ny seza voafidy;
    // ny tsindry + sy - ihany no mampiakatra sy mampidina azy.
    let pax = Math.max(1, Number(window.__dmPaxCount || 1));
    window.__dmPaxCount = pax;

    const u = d.user || {};
    const defName = u.role === "passenger" ? (u.name || "") : "";
    const defPhone = u.role === "passenger" ? (u.phone || "") : "";
    const baseFare = Number(t.fare || 0);

    const html =
      '<form id="dm-pax-booking-form" style="display:flex;flex-direction:column;gap:10px;">' +
      '<div class="field">' +
      '<label>Isan’ny mpandeha</label>' +
      '<div style="display:flex;align-items:center;gap:10px;">' +
      '<button type="button" id="dm-pax-minus" style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:18px;font-weight:700;cursor:pointer;">-</button>' +
      '<span id="dm-pax-val" style="min-width:28px;text-align:center;font-size:16px;font-weight:700;">' + pax + '</span>' +
      '<button type="button" id="dm-pax-plus" style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:18px;font-weight:700;cursor:pointer;">+</button>' +
      '<span id="dm-pax-status" style="font-size:12px;color:#475569;"></span>' +
      '</div>' +
      '</div>' +
      '<div class="field"><label>Anaran’ny mpandeha</label>' +
      '<input type="text" id="dm-f-name" value="' + String(defName).replace(/"/g, "&quot;") + '" placeholder="Anarana" required></div>' +
      '<div class="field"><label>Laharana finday</label>' +
      '<input type="text" id="dm-f-phone" value="' + String(defPhone).replace(/"/g, "&quot;") + '" placeholder="034 xx xxx xx" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-f-stoptype">' +
      '<option value="directe">Directe (' + (t.to || "Farany") + ')</option>' +
      '<option value="tapadalana">Tapadalana</option>' +
      '</select></div>' +
      '<div class="field" id="dm-f-stopplace-box" style="display:none;"><label>Toerana handehanany (Tapadalana)</label>' +
      '<input type="text" id="dm-f-stopplace" placeholder="Toerana hialana eny an-dalana"></div>' +
      '<div class="field"><label>Sarandalana (Ar)</label>' +
      '<input type="number" id="dm-f-fare" min="0" value="' + baseFare + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-f-paymode">' +
      '<option value="voaloa">Voaloa</option>' +
      '<option value="PA">P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div class="field" id="dm-f-paid-box"><label>Vola voaloa (Ar)</label>' +
      '<input type="number" id="dm-f-paid" min="0" value="' + (u.role === "passenger" ? 0 : baseFare * pax) + '"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">' +
      '<button type="button" data-close style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;">Fermer</button>' +
      '<button type="submit" id="dm-f-valider" style="padding:8px 16px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form>';

    showModalBox("Famandrihan-toerana (" + (t.from || "") + " → " + (t.to || "") + ")", html);

    const paxValEl = document.getElementById("dm-pax-val");
    const paxStatusEl = document.getElementById("dm-pax-status");
    const minusBtn = document.getElementById("dm-pax-minus");
    const plusBtn = document.getElementById("dm-pax-plus");
    const stopTypeEl = document.getElementById("dm-f-stoptype");
    const stopPlaceBox = document.getElementById("dm-f-stopplace-box");
    const fareEl = document.getElementById("dm-f-fare");
    const payModeEl = document.getElementById("dm-f-paymode");
    const paidBox = document.getElementById("dm-f-paid-box");
    const paidEl = document.getElementById("dm-f-paid");

    function updateAmounts() {
      const f = Math.max(0, Number(fareEl.value || 0));
      if (payModeEl.value === "PA") {
        paidBox.style.display = "none";
        paidEl.value = "0";
      } else {
        paidBox.style.display = "block";
        if (u.role !== "passenger") paidEl.value = String(f * pax);
      }
      if (paxStatusEl) {
        const pickedLen = window.__dmSeats.length;
        paxStatusEl.textContent = pickedLen < pax ? "Safidio seza " + (pax - pickedLen) + " ambiny" : "";
      }
    }

    function setPax(newPax) {
      pax = Math.max(1, Math.min(Number(t.seats || 50), Number(newPax || 1)));
      window.__dmPaxCount = pax;
      paxValEl.textContent = String(pax);
      updateAmounts();

      if (window.__dmSeats.length < pax) {
        window.__dmAwaitingExtraSeats = true;
        hideModalBox();
        if (typeof toast === "function") {
          toast("Safidio eo amin'ny seza ny toerana " + (pax - window.__dmSeats.length) + " ambiny.");
        }
      } else if (window.__dmSeats.length > pax) {
        window.__dmSeats = window.__dmSeats.slice(0, pax);
      }
    }

    minusBtn.onclick = () => setPax(pax - 1);
    plusBtn.onclick = () => setPax(pax + 1);
    stopTypeEl.onchange = () => {
      stopPlaceBox.style.display = stopTypeEl.value === "tapadalana" ? "block" : "none";
    };
    fareEl.oninput = updateAmounts;
    payModeEl.onchange = updateAmounts;
    updateAmounts();

    document.getElementById("dm-pax-booking-form").onsubmit = async (ev) => {
      ev.preventDefault();
      if (window.__dmSeats.length < pax) {
        window.__dmAwaitingExtraSeats = true;
        hideModalBox();
        if (typeof toast === "function") {
          toast("Mbola misy seza " + (pax - window.__dmSeats.length) + " tsy maintsy fidina.");
        }
        return;
      }

      const seatsToBook = window.__dmSeats.slice(0, pax).sort((a, b) => a - b);
      const payload = {
        name: document.getElementById("dm-f-name").value.trim(),
        phone: document.getElementById("dm-f-phone").value.trim(),
        seat: seatsToBook,
        count: pax,
        stopType: stopTypeEl.value,
        stopPlace: stopTypeEl.value === "tapadalana" ? document.getElementById("dm-f-stopplace").value.trim() : "",
        customFare: Math.max(0, Number(fareEl.value || 0)),
        payMode: payModeEl.value,
        paid: payModeEl.value === "PA" ? 0 : Math.max(0, Number(paidEl.value || 0))
      };

      try {
        if (u && u.remote) {
          const reqFn = typeof apiReq === "function" ? apiReq : window.apiReq;
          const resp = await reqFn("/api/trips/" + encodeURIComponent(t.id) + "/bookings", {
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
            status: u.role === "passenger" ? "pending" : "confirmed",
            createdAt: new Date().toISOString()
          });
        }
        saveDb(d);
        window.__dmSeats = [];
        window.__dmPaxCount = 1;
        window.__dmAwaitingExtraSeats = false;
        hideModalBox();
        if (typeof toast === "function") toast("Voatahiry ny famandrihan-toerana.");
        refreshTrip(t.id);
      } catch (err) {
        if (typeof toast === "function") toast(err.message || "Tsy tontosa ny famandrihana.");
      }
    };
  };

  window.openOccupiedWindow = function openOccupiedWindow(seatNum, tripId) {
    const d = getDb();
    const t = (d.trips || []).find((x) => String(x.id) === String(tripId || window.__dmTripId));
    if (!t) return;
    const b = (t.bookings || []).find(
      (x) => x.status !== "cancelled" && Array.isArray(x.seat) && x.seat.map(Number).includes(Number(seatNum))
    );
    if (!b) return;
    const u = d.user || {};
    const tel = String(b.phone || "").replace(/[^+\\d]/g, "");
    const msg = autoSmsText(t);
    const fareShown = b.customFare != null ? b.customFare : (b.paid || t.fare || 0);

    const html =
      '<div style="display:flex;flex-direction:column;gap:10px;">' +
      '<div style="background:#f8fafc;border:1px solid #cbd5e1;padding:10px;border-radius:8px;">' +
      '<div><b>Seza #' + b.seat.join(", ") + '</b> · Sata: <b>' + (b.status === "confirmed" ? "Voamarina" : "Miandry") + '</b></div>' +
      '<div>Anarana: <b>' + (b.name || "-") + '</b></div>' +
      '<div>Finday: <b>' + (b.phone || "-") + '</b></div>' +
      '<div>Fialana: <b>' + (b.stopType || "directe") + '</b> ' + (b.stopPlace ? "(" + b.stopPlace + ")" : "") + '</div>' +
      '<div>Fandoavana: <b>' + (b.payMode === "PA" ? "P.A. (Tonga any vao mandoa)" : "Voaloa (" + (b.paid || 0) + " Ar)") + '</b> · Sarandalana: <b>' + fareShown + ' Ar</b></div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
      '<a href="tel:' + tel + '" style="padding:8px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;">📞 Antso</a>' +
      '<a href="sms:' + tel + '" style="padding:8px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;">💬 Message</a>' +
      '<a href="sms:' + tel + '?body=' + encodeURIComponent(msg) + '" style="padding:8px 12px;border-radius:8px;background:#0f766e;color:#fff;text-decoration:none;font-weight:700;">⚡ Message automatique</a>' +
      '<button type="button" id="dm-oc-mod" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:700;cursor:pointer;">✏️ Modifier</button>' +
      (b.status !== "confirmed"
        ? '<button type="button" id="dm-oc-conf" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:700;cursor:pointer;">✅ Confirmer</button>'
        : '') +
      '</div>' +
      '<div style="font-size:12px;background:#f1f5f9;padding:8px;border-radius:8px;">' + msg + '</div>' +
      '<form id="dm-oc-form" style="display:none;flex-direction:column;gap:8px;border-top:1px solid #e2e8f0;padding-top:10px;">' +
      '<div class="field"><label>Anarana</label><input id="dm-om-name" value="' + String(b.name || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Finday</label><input id="dm-om-phone" value="' + String(b.phone || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-om-stoptype">' +
      '<option value="directe" ' + (b.stopType !== "tapadalana" ? "selected" : "") + '>Directe</option>' +
      '<option value="tapadalana" ' + (b.stopType === "tapadalana" ? "selected" : "") + '>Tapadalana</option>' +
      '</select></div>' +
      '<div class="field"><label>Toerana (Tapadalana)</label><input id="dm-om-stopplace" value="' + String(b.stopPlace || "").replace(/"/g, "&quot;") + '"></div>' +
      '<div class="field"><label>Sarandalana (Ar)</label><input type="number" id="dm-om-fare" value="' + fareShown + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-om-paymode">' +
      '<option value="voaloa" ' + (b.payMode !== "PA" ? "selected" : "") + '>Voaloa</option>' +
      '<option value="PA" ' + (b.payMode === "PA" ? "selected" : "") + '>P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
      '<button type="submit" style="padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form></div>';

    showModalBox("Mombamomba ny mpandeha — Seza #" + seatNum, html);

    const modBtn = document.getElementById("dm-oc-mod");
    const ocForm = document.getElementById("dm-oc-form");
    if (modBtn && ocForm) {
      modBtn.onclick = () => {
        ocForm.style.display = ocForm.style.display === "none" ? "flex" : "none";
      };
    }

    const confBtn = document.getElementById("dm-oc-conf");
    if (confBtn) {
      confBtn.onclick = async () => {
        try {
          if (u && u.remote) {
            const reqFn = typeof apiReq === "function" ? apiReq : window.apiReq;
            const resp = await reqFn("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              body: JSON.stringify({ status: "confirmed" })
            });
            if (resp && resp.trip) {
              const idx = d.trips.findIndex((x) => x.id === t.id);
              if (idx >= 0) d.trips[idx] = resp.trip;
            }
          } else {
            b.status = "confirmed";
          }
          saveDb(d);
          if (typeof toast === "function") toast("Voamarina.");
          window.openOccupiedWindow(seatNum, t.id);
          refreshTrip(t.id);
        } catch (err) {
          if (typeof toast === "function") toast(err.message || "Tsy tontosa.");
        }
      };
    }

    if (ocForm) {
      ocForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const pm = document.getElementById("dm-om-paymode").value;
        const fv = Math.max(0, Number(document.getElementById("dm-om-fare").value || 0));
        const upd = {
          name: document.getElementById("dm-om-name").value.trim(),
          phone: document.getElementById("dm-om-phone").value.trim(),
          stopType: document.getElementById("dm-om-stoptype").value,
          stopPlace: document.getElementById("dm-om-stopplace").value.trim(),
          customFare: fv,
          payMode: pm,
          paid: pm === "PA" ? 0 : fv * (Array.isArray(b.seat) ? b.seat.length : 1)
        };
        try {
          if (u && u.remote) {
            const reqFn = typeof apiReq === "function" ? apiReq : window.apiReq;
            const resp = await reqFn("/api/bookings/" + encodeURIComponent(b.id), {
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
          saveDb(d);
          if (typeof toast === "function") toast("Voatahiry ny fanovana.");
          window.openOccupiedWindow(seatNum, t.id);
          refreshTrip(t.id);
        } catch (err) {
          if (typeof toast === "function") toast(err.message || "Tsy tontosa.");
        }
      };
    }
  };

  document.addEventListener("click", function (ev) {
    const tripTrigger = ev.target && ev.target.closest ? ev.target.closest("[data-open-trip], [data-trip]") : null;
    if (tripTrigger) {
      const tid = tripTrigger.getAttribute("data-open-trip") || tripTrigger.getAttribute("data-trip");
      if (tid) window.__dmTripId = tid;
    }

    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-occupied], [data-seat], .seat") : null;
    if (!seatEl) return;

    const tid =
      seatEl.getAttribute("data-trip") ||
      (seatEl.closest("[data-trip]") && seatEl.closest("[data-trip]").getAttribute("data-trip")) ||
      window.__dmTripId;

    const occAttr = seatEl.getAttribute("data-occupied");
    const isOcc =
      (occAttr !== null && occAttr !== "") ||
      seatEl.classList.contains("occupied") ||
      seatEl.classList.contains("taken") ||
      seatEl.disabled;

    const seatNum = Number(
      occAttr ||
      seatEl.getAttribute("data-seat") ||
      seatEl.getAttribute("data-seat-num") ||
      (seatEl.textContent || "").replace(/[^\\d]/g, "")
    );
    if (!seatNum || Number.isNaN(seatNum)) return;

    ev.preventDefault();
    ev.stopPropagation();

    if (isOcc) {
      window.openOccupiedWindow(seatNum, tid);
      return;
    }

    if (!window.__dmSeats.includes(seatNum)) {
      window.__dmSeats.push(seatNum);
    }

    // Raha efa niandry seza fanampiny (satria nampiakatra isan'ny mpandeha tamin'ny +)
    if (window.__dmAwaitingExtraSeats) {
      if (window.__dmSeats.length >= window.__dmPaxCount) {
        window.__dmAwaitingExtraSeats = false;
        window.openBookingWindow(tid, window.__dmSeats);
      } else if (typeof toast === "function") {
        toast("Safidio ny seza " + (window.__dmPaxCount - window.__dmSeats.length) + " ambiny.");
      }
      return;
    }

    // Raha manindry seza voalohany: sokafy mivantana ny fenêtre tsy mampiakatra isan'ny mpandeha
    window.__dmPaxCount = 1;
    window.openBookingWindow(tid, [seatNum]);
  }, true);
})();
`;

app = app + "\n" + patch;
fs.writeFileSync("app.js", app, "utf8");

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
console.log("Voapetraka ny V5 (fenetre misokatra mivantana + +/- mampiakatra/mampidina isan'ny mpandeha).");
