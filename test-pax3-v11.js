const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\/\* DIAMORA_AUTO_REOPEN_VALIDER_V10 \*\/[\s\S]*$/m, "").trim();

const v11 = `
/* DIAMORA_TEST_PAX3_AUTO_RETURN_V11 */
(function () {
  if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
  if (typeof window.__dmPax !== "number") window.__dmPax = 1;
  if (typeof window.__dmNeedExtra !== "boolean") window.__dmNeedExtra = false;
  if (typeof window.__dmTrip === "undefined") window.__dmTrip = null;
  if (typeof window.__dmDraft === "undefined") window.__dmDraft = null;

  function dbg(step, extra) {
    const info = {
      step,
      trip: window.__dmTrip,
      pax: window.__dmPax,
      seats: Array.isArray(window.__dmSeats) ? [...window.__dmSeats] : [],
      needExtra: window.__dmNeedExtra,
      ...(extra || {})
    };
    window.__dmLastTrace = info;
    console.log("[DM_TEST]", step, info);
  }

  function getStore() {
    try {
      if (typeof db !== "undefined" && db) {
        window.db = db;
        return db;
      }
    } catch (_) {}
    if (!window.db) window.db = { trips: [], parcels: [], accounts: [], user: null };
    return window.db;
  }

  function saveStore(d) {
    window.db = d;
    try { if (typeof db !== "undefined") db = d; } catch (_) {}
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
  }

  function redrawTrip(tripId) {
    try { if (typeof render === "function") render(); } catch (_) {}
    try { if (typeof window.render === "function") window.render(); } catch (_) {}
    if (tripId) {
      try { if (typeof openTrip === "function") openTrip(tripId); } catch (_) {}
      try { if (typeof window.openTrip === "function") window.openTrip(tripId); } catch (_) {}
    }
    setTimeout(() => {
      arrangeSeatGrid();
      paintSelectedSeats();
    }, 30);
  }

  function ensureTripOpen(tripId) {
    const tid = tripId || window.__dmTrip;
    if (!tid) return;
    const hasSeats = document.querySelector("[data-seat], .seat");
    if (!hasSeats) {
      try { if (typeof openTrip === "function") openTrip(tid); } catch (_) {}
      try { if (typeof window.openTrip === "function") window.openTrip(tid); } catch (_) {}
    }
    setTimeout(() => {
      arrangeSeatGrid();
      paintSelectedSeats();
    }, 30);
  }

  function notify(msg) {
    try { if (typeof toast === "function") { toast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(msg); return; } } catch (_) {}
  }

  function openDlg(title, html) {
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
      '<div class="modalbody" style="padding:16px;max-height:80vh;overflow:auto;">' + html + '</div>';
    try {
      if (typeof dlg.showModal === "function" && !dlg.open) dlg.showModal();
      else dlg.setAttribute("open", "true");
    } catch (_) {
      dlg.setAttribute("open", "true");
    }
    dlg.querySelectorAll("[data-close], .close").forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.__dmNeedExtra = false;
        window.__dmSeats = [];
        window.__dmPax = 1;
        window.__dmDraft = null;
        paintSelectedSeats();
        closeDlg();
        dbg("modal_closed");
      };
    });
  }

  function closeDlg() {
    const dlg = document.getElementById("modal");
    if (!dlg) return;
    try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
    dlg.removeAttribute("open");
    dlg.classList.remove("open", "active", "show");
  }

  function minus20(timeStr) {
    const m = String(timeStr || "").trim().match(/^(\\d{1,2})[:h](\\d{2})$/i);
    if (!m) return "20 minitra alohan'ny ora hiangana";
    let total = Number(m[1]) * 60 + Number(m[2]) - 20;
    if (total < 0) total += 1440;
    return String(Math.floor(total / 60) % 24).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
  }

  function autoMessage(trip) {
    const d = getStore();
    const coop = (trip && (trip.coop || trip.cooperative)) || (d.user && d.user.coop) || "Koperativa";
    const limit = minus20(trip && trip.time);
    return "faly miarahaba anao izay eo amin’ny " + coop + " , aza tara ianao fa amin’ny " + limit + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  }

  function findPrimaryReservation(trip, leadSeatNum) {
    if (!trip || !Array.isArray(trip.bookings)) return null;
    return trip.bookings.find(
      (b) => b.status !== "cancelled" && Array.isArray(b.seat) && b.seat.map(Number).includes(Number(leadSeatNum))
    ) || null;
  }

  function arrangeSeatGrid() {
    const containers = document.querySelectorAll(".seats, .seat-grid, .bus, .seatmap");
    containers.forEach((grid) => {
      if (grid.dataset.dmArranged === "1") return;
      const seatItems = Array.from(grid.querySelectorAll("[data-seat], [data-occupied], .seat")).filter(
        (el) => !el.classList.contains("driver") && !el.dataset.dmDriver
      );
      if (!seatItems.length) return;

      seatItems.sort((a, b) => {
        const na = Number(a.getAttribute("data-occupied") || a.getAttribute("data-seat") || (a.textContent || "").replace(/[^\\d]/g, "") || 0);
        const nb = Number(b.getAttribute("data-occupied") || b.getAttribute("data-seat") || (b.textContent || "").replace(/[^\\d]/g, "") || 0);
        return na - nb;
      });

      Array.from(grid.querySelectorAll(".driver, [data-dm-driver]")).forEach((d) => d.remove());

      grid.style.display = "grid";
      grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
      grid.style.gap = "8px";
      grid.style.alignItems = "stretch";

      const drv = document.createElement("div");
      drv.setAttribute("data-dm-driver", "1");
      drv.className = "driver";
      drv.textContent = "Chauffeur";
      drv.style.cssText =
        "grid-column: span 2; display:flex; align-items:center; justify-content:center; " +
        "padding:10px 8px; border-radius:8px; background:#1e293b; color:#fff; font-weight:700; " +
        "user-select:none; pointer-events:none;";

      grid.innerHTML = "";
      grid.appendChild(drv);
      seatItems.forEach((item) => {
        item.style.gridColumn = "span 1";
        grid.appendChild(item);
      });
      grid.dataset.dmArranged = "1";
    });
  }

  function paintSelectedSeats() {
    const selected = Array.isArray(window.__dmSeats) ? window.__dmSeats.map(Number) : [];
    const primarySeat = selected.length ? selected[0] : null;
    const extraSeats = selected.slice(1);

    document.querySelectorAll("[data-seat], .seat").forEach((el) => {
      if (el.classList.contains("driver") || el.dataset.dmDriver) return;
      const occVal = el.getAttribute("data-occupied");
      if (occVal !== null && occVal !== "") return;

      const num = Number(el.getAttribute("data-seat") || (el.textContent || "").replace(/[^\\d]/g, ""));
      if (!num) return;

      if (num === primarySeat) {
        el.style.backgroundColor = "#facc15";
        el.style.borderColor = "#ca8a04";
        el.style.color = "#111827";
        el.style.fontWeight = "700";
      } else if (extraSeats.includes(num)) {
        el.style.backgroundColor = "#22c55e";
        el.style.borderColor = "#15803d";
        el.style.color = "#ffffff";
        el.style.fontWeight = "700";
      } else {
        el.style.backgroundColor = "";
        el.style.borderColor = "";
        el.style.color = "";
        el.style.fontWeight = "";
      }
    });
  }

  window.openReservationForm = function openReservationForm(tripId, initialSeats) {
    const d = getStore();
    const trips = Array.isArray(d.trips) ? d.trips : [];
    const t = trips.find((x) => String(x.id) === String(tripId || window.__dmTrip)) || trips[0];
    if (!t) {
      notify("Tsy hita ny dia hanaovana reservation.");
      dbg("openReservationForm_no_trip", { tripId });
      return;
    }
    window.__dmTrip = t.id;

    if (Array.isArray(initialSeats) && initialSeats.length) {
      const uniq = [];
      initialSeats.map(Number).filter((n) => n > 0).forEach((n) => {
        if (!uniq.includes(n)) uniq.push(n);
      });
      window.__dmSeats = uniq;
    } else if (!window.__dmSeats.length) {
      window.__dmSeats = [1];
    }

    let pax = Math.max(1, Number(window.__dmPax || 1));
    window.__dmPax = pax;

    const u = d.user || {};
    const existingLead = findPrimaryReservation(t, window.__dmSeats[0]);
    const draft = window.__dmDraft || {};
    const defName = draft.name !== undefined
      ? draft.name
      : (existingLead && existingLead.name ? existingLead.name : (u.role === "passenger" ? (u.name || "") : ""));
    const defPhone = draft.phone !== undefined
      ? draft.phone
      : (existingLead && existingLead.phone ? existingLead.phone : (u.role === "passenger" ? (u.phone || "") : ""));
    const defStopType = draft.stopType || (existingLead && existingLead.stopType) || "directe";
    const defStopPlace = draft.stopPlace !== undefined ? draft.stopPlace : ((existingLead && existingLead.stopPlace) || "");
    const baseFare = draft.customFare !== undefined
      ? Number(draft.customFare)
      : Number((existingLead && existingLead.customFare != null ? existingLead.customFare : t.fare) || 0);
    const defPayMode = draft.payMode || (existingLead && existingLead.payMode) || "voaloa";
    const defPaid = draft.paid !== undefined
      ? Number(draft.paid)
      : (u.role === "passenger" ? 0 : baseFare * pax);

    const html =
      '<form id="dm-res-form" style="display:flex;flex-direction:column;gap:10px;">' +
      '<div class="field">' +
      '<label>Isan’ny mpandeha</label>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" id="dm-p-dec" style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:18px;font-weight:700;cursor:pointer;">-</button>' +
      '<span id="dm-p-num" style="min-width:28px;text-align:center;font-size:16px;font-weight:700;">' + pax + '</span>' +
      '<button type="button" id="dm-p-inc" style="width:36px;height:36px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:18px;font-weight:700;cursor:pointer;">+</button>' +
      '<button type="button" id="dm-p-ok" style="padding:8px 14px;border-radius:8px;border:0;background:#2563eb;color:#fff;font-weight:700;cursor:pointer;">OK</button>' +
      '<span id="dm-p-note" style="font-size:12px;color:#475569;"></span>' +
      '</div></div>' +
      '<div class="field"><label>Anaran’ny mpandeha</label>' +
      '<input type="text" id="dm-r-name" value="' + String(defName).replace(/"/g, "&quot;") + '" placeholder="Anaran’ny mpandeha" required></div>' +
      '<div class="field"><label>Laharana finday</label>' +
      '<input type="text" id="dm-r-phone" value="' + String(defPhone).replace(/"/g, "&quot;") + '" placeholder="034 xx xxx xx" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-r-stoptype">' +
      '<option value="directe" ' + (defStopType !== "tapadalana" ? "selected" : "") + '>Directe (' + (t.to || "Farany") + ')</option>' +
      '<option value="tapadalana" ' + (defStopType === "tapadalana" ? "selected" : "") + '>Tapadalana</option>' +
      '</select></div>' +
      '<div class="field" id="dm-r-stopplace-wrap" style="display:' + (defStopType === "tapadalana" ? "block" : "none") + ';"><label>Toerana handehanany (Tapadalana)</label>' +
      '<input type="text" id="dm-r-stopplace" value="' + String(defStopPlace).replace(/"/g, "&quot;") + '" placeholder="Toerana hialana eny an-dalana"></div>' +
      '<div class="field"><label>Sarandalana (Ar)</label>' +
      '<input type="number" id="dm-r-fare" min="0" value="' + baseFare + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-r-paymode">' +
      '<option value="voaloa" ' + (defPayMode !== "PA" ? "selected" : "") + '>Voaloa</option>' +
      '<option value="PA" ' + (defPayMode === "PA" ? "selected" : "") + '>P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div class="field" id="dm-r-paid-wrap"><label>Vola voaloa (Ar)</label>' +
      '<input type="number" id="dm-r-paid" min="0" value="' + defPaid + '"></div>' +
      '<div id="dm-r-err" style="color:#dc2626;font-size:13px;display:none;"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">' +
      '<button type="button" data-close style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;">Fermer</button>' +
      '<button type="submit" id="dm-r-submit" style="padding:8px 16px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form>';

    openDlg("Famandrihan-toerana (" + (t.from || "") + " → " + (t.to || "") + ")", html);
    paintSelectedSeats();
    dbg("openReservationForm_shown", { seats: window.__dmSeats, pax });

    const pNum = document.getElementById("dm-p-num");
    const pNote = document.getElementById("dm-p-note");
    const pDec = document.getElementById("dm-p-dec");
    const pInc = document.getElementById("dm-p-inc");
    const pOk = document.getElementById("dm-p-ok");
    const nameInput = document.getElementById("dm-r-name");
    const phoneInput = document.getElementById("dm-r-phone");
    const stopType = document.getElementById("dm-r-stoptype");
    const stopWrap = document.getElementById("dm-r-stopplace-wrap");
    const stopPlaceInput = document.getElementById("dm-r-stopplace");
    const fareInput = document.getElementById("dm-r-fare");
    const payMode = document.getElementById("dm-r-paymode");
    const paidWrap = document.getElementById("dm-r-paid-wrap");
    const paidInput = document.getElementById("dm-r-paid");
    const errBox = document.getElementById("dm-r-err");

    function saveDraft() {
      window.__dmDraft = {
        name: nameInput.value,
        phone: phoneInput.value,
        stopType: stopType.value,
        stopPlace: stopPlaceInput.value,
        customFare: Number(fareInput.value || 0),
        payMode: payMode.value,
        paid: Number(paidInput.value || 0)
      };
    }

    function refreshTotals() {
      const f = Math.max(0, Number(fareInput.value || 0));
      if (payMode.value === "PA") {
        paidWrap.style.display = "none";
        paidInput.value = "0";
      } else {
        paidWrap.style.display = "block";
        if (u.role !== "passenger") paidInput.value = String(f * pax);
      }
      if (pNote) {
        const rem = pax - window.__dmSeats.length;
        pNote.textContent = rem > 0 ? "Tsindrio OK raha hifidy seza " + rem + " ambiny" : "";
      }
    }

    function stepPax(delta) {
      pax = Math.max(1, Math.min(Number(t.seats || 50), pax + delta));
      window.__dmPax = pax;
      pNum.textContent = String(pax);
      refreshTotals();
      saveDraft();
      dbg("stepPax", { pax });
    }

    pDec.onclick = (e) => { e.preventDefault(); e.stopPropagation(); stepPax(-1); };
    pInc.onclick = (e) => { e.preventDefault(); e.stopPropagation(); stepPax(1); };

    pOk.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      saveDraft();
      window.__dmPax = pax;
      if (window.__dmSeats.length > pax) {
        window.__dmSeats = window.__dmSeats.slice(0, pax);
      }
      if (window.__dmSeats.length < pax) {
        window.__dmNeedExtra = true;
        closeDlg();
        ensureTripOpen(t.id);
        dbg("ok_need_extra", { need: pax - window.__dmSeats.length });
        notify("Safidio eo amin'ny seza ny toerana " + (pax - window.__dmSeats.length) + " ambiny.");
      } else {
        window.__dmNeedExtra = false;
        paintSelectedSeats();
        dbg("ok_enough_seats");
        notify("Efa ampy (" + pax + ") ny seza voafidy.");
      }
    };

    stopType.onchange = () => {
      stopWrap.style.display = stopType.value === "tapadalana" ? "block" : "none";
      saveDraft();
    };
    fareInput.oninput = () => { refreshTotals(); saveDraft(); };
    payMode.onchange = () => { refreshTotals(); saveDraft(); };
    refreshTotals();

    document.getElementById("dm-res-form").onsubmit = async (ev) => {
      ev.preventDefault();
      errBox.style.display = "none";

      if (window.__dmSeats.length < pax) {
        saveDraft();
        window.__dmNeedExtra = true;
        closeDlg();
        ensureTripOpen(t.id);
        dbg("submit_incomplete_seats");
        notify("Tsindrio OK na safidio aloha ny seza " + (pax - window.__dmSeats.length) + " ambiny.");
        return;
      }

      const seatsArr = window.__dmSeats.slice(0, pax);
      const leadRes = findPrimaryReservation(t, seatsArr[0]);
      const passengerName = (nameInput.value.trim() || (leadRes && leadRes.name) || "").trim();
      const passengerPhone = (phoneInput.value.trim() || (leadRes && leadRes.phone) || "").trim();

      const bodyObj = {
        name: passengerName,
        phone: passengerPhone,
        seat: seatsArr,
        leadSeat: seatsArr[0],
        count: pax,
        stopType: stopType.value,
        stopPlace: stopType.value === "tapadalana" ? stopPlaceInput.value.trim() : "",
        customFare: Math.max(0, Number(fareInput.value || 0)),
        payMode: payMode.value,
        paid: payMode.value === "PA" ? 0 : Math.max(0, Number(paidInput.value || 0))
      };

      try {
        if (u && u.remote) {
          const res = await fetch("/api/trips/" + encodeURIComponent(t.id) + "/bookings", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(bodyObj)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || ("Tsy tontosa (" + res.status + ")"));
          }
          if (data && data.trip) {
            const idx = d.trips.findIndex((x) => String(x.id) === String(t.id));
            if (idx >= 0) d.trips[idx] = data.trip;
          } else {
            t.bookings = t.bookings || [];
            t.bookings.push({ id: data.id || ("R" + Date.now()), ...bodyObj, status: data.status || "confirmed" });
          }
        } else {
          t.bookings = t.bookings || [];
          t.bookings.push({
            id: "R" + Date.now(),
            ...bodyObj,
            status: u.role === "passenger" ? "pending" : "confirmed",
            createdAt: new Date().toISOString()
          });
        }

        saveStore(d);
        dbg("submit_success", { seatsArr, passengerName });
        window.__dmSeats = [];
        window.__dmPax = 1;
        window.__dmNeedExtra = false;
        window.__dmDraft = null;
        paintSelectedSeats();
        closeDlg();
        notify("Tafiditra ny mpandeha (" + passengerName + ") amin'ny seza: " + seatsArr.join(", "));
        redrawTrip(t.id);
      } catch (err) {
        dbg("submit_error", { error: err && err.message });
        errBox.style.display = "block";
        errBox.textContent = err && err.message ? err.message : "Nisy olana tamin'ny reservation.";
        notify(errBox.textContent);
      }
    };
  };

  window.openOccupiedDetails = function openOccupiedDetails(seatNum, tripId) {
    const d = getStore();
    const t = (d.trips || []).find((x) => String(x.id) === String(tripId || window.__dmTrip));
    if (!t) return;
    const b = (t.bookings || []).find(
      (x) => x.status !== "cancelled" && Array.isArray(x.seat) && x.seat.map(Number).includes(Number(seatNum))
    );
    if (!b) return;
    const u = d.user || {};
    const tel = String(b.phone || "").replace(/[^+\\d]/g, "");
    const msg = autoMessage(t);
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
      '<button type="button" id="dm-od-edit" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:700;cursor:pointer;">✏️ Modifier</button>' +
      (b.status !== "confirmed"
        ? '<button type="button" id="dm-od-conf" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:700;cursor:pointer;">✅ Confirmer</button>'
        : '') +
      '</div>' +
      '<div style="font-size:12px;background:#f1f5f9;padding:8px;border-radius:8px;">' + msg + '</div>' +
      '<form id="dm-od-form" style="display:none;flex-direction:column;gap:8px;border-top:1px solid #e2e8f0;padding-top:10px;">' +
      '<div class="field"><label>Anarana</label><input id="dm-od-name" value="' + String(b.name || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Finday</label><input id="dm-od-phone" value="' + String(b.phone || "").replace(/"/g, "&quot;") + '" required></div>' +
      '<div class="field"><label>Toerana hialana</label>' +
      '<select id="dm-od-stoptype">' +
      '<option value="directe" ' + (b.stopType !== "tapadalana" ? "selected" : "") + '>Directe</option>' +
      '<option value="tapadalana" ' + (b.stopType === "tapadalana" ? "selected" : "") + '>Tapadalana</option>' +
      '</select></div>' +
      '<div class="field"><label>Toerana (Tapadalana)</label><input id="dm-od-stopplace" value="' + String(b.stopPlace || "").replace(/"/g, "&quot;") + '"></div>' +
      '<div class="field"><label>Sarandalana (Ar)</label><input type="number" id="dm-od-fare" value="' + fareShown + '"></div>' +
      '<div class="field"><label>Fandoavam-bola</label>' +
      '<select id="dm-od-paymode">' +
      '<option value="voaloa" ' + (b.payMode !== "PA" ? "selected" : "") + '>Voaloa</option>' +
      '<option value="PA" ' + (b.payMode === "PA" ? "selected" : "") + '>P.A. (Tonga any vao mandoa)</option>' +
      '</select></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
      '<button type="submit" style="padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:700;cursor:pointer;">Valider</button>' +
      '</div></form></div>';

    openDlg("Mombamomba ny mpandeha — Seza #" + seatNum, html);

    const editBtn = document.getElementById("dm-od-edit");
    const odForm = document.getElementById("dm-od-form");
    if (editBtn && odForm) {
      editBtn.onclick = () => {
        odForm.style.display = odForm.style.display === "none" ? "flex" : "none";
      };
    }

    const confBtn = document.getElementById("dm-od-conf");
    if (confBtn) {
      confBtn.onclick = async () => {
        try {
          if (u && u.remote) {
            const res = await fetch("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "confirmed" })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (data && data.trip) {
              const idx = d.trips.findIndex((x) => String(x.id) === String(t.id));
              if (idx >= 0) d.trips[idx] = data.trip;
            } else b.status = "confirmed";
          } else {
            b.status = "confirmed";
          }
          saveStore(d);
          notify("Voamarina.");
          window.openOccupiedDetails(seatNum, t.id);
          redrawTrip(t.id);
        } catch (err) {
          notify(err.message || "Tsy tontosa.");
        }
      };
    }

    if (odForm) {
      odForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const pm = document.getElementById("dm-od-paymode").value;
        const fv = Math.max(0, Number(document.getElementById("dm-od-fare").value || 0));
        const upd = {
          name: document.getElementById("dm-od-name").value.trim(),
          phone: document.getElementById("dm-od-phone").value.trim(),
          stopType: document.getElementById("dm-od-stoptype").value,
          stopPlace: document.getElementById("dm-od-stopplace").value.trim(),
          customFare: fv,
          payMode: pm,
          paid: pm === "PA" ? 0 : fv * (Array.isArray(b.seat) ? b.seat.length : 1)
        };
        try {
          if (u && u.remote) {
            const res = await fetch("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(upd)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
            if (data && data.trip) {
              const idx = d.trips.findIndex((x) => String(x.id) === String(t.id));
              if (idx >= 0) d.trips[idx] = data.trip;
            } else Object.assign(b, upd);
          } else {
            Object.assign(b, upd);
          }
          saveStore(d);
          notify("Voatahiry ny fanovana.");
          window.openOccupiedDetails(seatNum, t.id);
          redrawTrip(t.id);
        } catch (err) {
          notify(err.message || "Tsy tontosa.");
        }
      };
    }
  };

  document.addEventListener("click", function (ev) {
    const tripEl = ev.target && ev.target.closest ? ev.target.closest("[data-open-trip], [data-trip]") : null;
    if (tripEl) {
      const tid = tripEl.getAttribute("data-open-trip") || tripEl.getAttribute("data-trip");
      if (tid) window.__dmTrip = tid;
    }

    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-occupied], [data-seat], .seat") : null;
    if (!seatEl || seatEl.classList.contains("driver") || seatEl.dataset.dmDriver) return;

    const tid =
      seatEl.getAttribute("data-trip") ||
      (seatEl.closest("[data-trip]") && seatEl.closest("[data-trip]").getAttribute("data-trip")) ||
      window.__dmTrip;

    const occVal = seatEl.getAttribute("data-occupied");
    const isOccupied = occVal !== null && occVal !== "";
    const seatNum = Number(occVal || seatEl.getAttribute("data-seat") || (seatEl.textContent || "").replace(/[^\\d]/g, ""));
    if (!seatNum || Number.isNaN(seatNum)) return;

    ev.preventDefault();
    ev.stopPropagation();
    dbg("seat_clicked", { seatNum, isOccupied, tid });

    if (isOccupied) {
      window.openOccupiedDetails(seatNum, tid);
      return;
    }

    if (window.__dmNeedExtra) {
      if (seatNum !== window.__dmSeats[0]) {
        const idx = window.__dmSeats.indexOf(seatNum);
        if (idx > 0) {
          window.__dmSeats.splice(idx, 1);
        } else if (window.__dmSeats.length < window.__dmPax) {
          window.__dmSeats.push(seatNum);
        }
      }
      paintSelectedSeats();

      const rem = window.__dmPax - window.__dmSeats.length;
      if (rem <= 0) {
        window.__dmNeedExtra = false;
        dbg("extra_seats_complete_reopening_form", { seats: window.__dmSeats });
        window.openReservationForm(tid, window.__dmSeats);
      } else {
        dbg("extra_seat_picked_waiting", { picked: seatNum, rem });
        notify("Voafidy ny seza " + seatNum + " (maitso). Mbola mila seza " + rem + " ambiny.");
      }
      return;
    }

    window.__dmPax = 1;
    window.__dmDraft = null;
    window.__dmSeats = [seatNum];
    paintSelectedSeats();
    window.openReservationForm(tid, [seatNum]);
  }, true);

  const obs = new MutationObserver(() => {
    arrangeSeatGrid();
    paintSelectedSeats();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") {
    arrangeSeatGrid();
    paintSelectedSeats();
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      arrangeSeatGrid();
      paintSelectedSeats();
    });
  }
})();
`;

app = app + "\n" + v11;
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
console.log("Voapetraka ny V11 test script.");
