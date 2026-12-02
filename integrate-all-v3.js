const fs = require("fs");
const path = require("path");

// ==========================================
// 1. SERVER.JS: Confirmation chauffeur + customFare + PA
// ==========================================
let srv = fs.readFileSync("server.js", "utf8");

if (!srv.includes("/* CONFIRM_DRIVER_ROUTES_V3 */")) {
  const driverRoutes = `
    /* CONFIRM_DRIVER_ROUTES_V3 */
    if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mahazo mijery.'});
      let list=(db.accounts||[]).filter(a=>['driver','parcelDriver'].includes(a.role)&&(!u.coop||a.coop===u.coop)&&a.approved===false).map(a=>publicUser(a));
      return send(res,200,{drivers:list,pendingDrivers:list,accounts:list});
    }
    let approveDrvRoute=p.match(/^\\/api\\/(?:guichet\\/approve-driver|accounts\\/([^/]+)\\/approve)$/);
    if((req.method==='POST'||req.method==='PATCH')&&approveDrvRoute){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mankatoa chauffeur.'});
      let v=await body(req);
      let targetId=approveDrvRoute[1]||v.id||v.driverId||v.accountId;
      let acc=(db.accounts||[]).find(a=>a.id===targetId||phone(a.phone)===phone(v.phone||''));
      if(!acc)return send(res,404,{error:'Tsy hita io chauffeur io.'});
      if(u.coop&&acc.coop&&acc.coop!==u.coop)return send(res,403,{error:'Tsy ao amin’ny koperativanao io chauffeur io.'});
      acc.approved=v.approved===false?false:true;
      acc.approvedAt=new Date().toISOString();
      acc.approvedBy=u.name;
      audit(db,u,'driver_approved',acc.id);
      save(db);
      return send(res,200,{ok:true,account:publicUser(acc),driver:publicUser(acc)});
    }`;
  const anchor = "return send(res,404,{error:'Tsy misy io lalana io.'});";
  if (srv.includes(anchor)) {
    srv = srv.replace(anchor, driverRoutes + "\n    " + anchor);
  }
}

// Ampidiro customFare sy payMode='PA' ao amin'ny booking creation & update
srv = srv.replace(
  "paid:Math.max(0,+v.paid||0),stopType:String(v.stopType||'directe').slice(0,30),stopPlace:String(v.stopPlace||'').slice(0,100),payMode:String(v.payMode||'').slice(0,30)",
  "paid:(v.payMode==='PA'?0:Math.max(0,+v.paid||0)),customFare:(v.customFare!==undefined&&v.customFare!==''?Math.max(0,+v.customFare):null),stopType:String(v.stopType||'directe').slice(0,30),stopPlace:String(v.stopPlace||'').slice(0,100),payMode:String(v.payMode||'').slice(0,30)"
);

srv = srv.replace(
  "b.name=String(v.name??b.name).slice(0,100);b.phone=phone(v.phone||b.phone);b.paid=Math.max(0,+(v.paid??b.paid));b.seat=seats;",
  "b.name=String(v.name??b.name).slice(0,100);b.phone=phone(v.phone||b.phone);if(v.stopType!==undefined)b.stopType=String(v.stopType).slice(0,30);if(v.stopPlace!==undefined)b.stopPlace=String(v.stopPlace).slice(0,100);if(v.payMode!==undefined)b.payMode=String(v.payMode).slice(0,30);if(v.customFare!==undefined&&v.customFare!=='')b.customFare=Math.max(0,+v.customFare);b.paid=(b.payMode==='PA'?0:Math.max(0,+(v.paid??b.paid)));b.seat=seats;"
);

fs.writeFileSync("server.js", srv, "utf8");
console.log("1/3: Voavao ny server.js.");

// ==========================================
// 2. APP.JS: Fiche mpandeha (isan'ny mpandeha + tapadalana + sarandalana + PA),
//            Occupied seat (mombamomba + modifier + appel + sms + message auto),
//            Confirmation chauffeur
// ==========================================
let app = fs.readFileSync("app.js", "utf8");

if (!app.includes("/* DIAMORA_REAL_INTEGRATION_V3 */")) {
  const integrationCode = `
/* DIAMORA_REAL_INTEGRATION_V3 */
(function () {
  function minus20Min(timeStr) {
    const raw = String(timeStr || "").trim();
    const m = raw.match(/^(\\d{1,2})[:h](\\d{2})$/i);
    if (!m) return "20 minitra alohan'ny fiaingana";
    let total = Number(m[1]) * 60 + Number(m[2]) - 20;
    if (total < 0) total += 1440;
    const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    return hh + ":" + mm;
  }

  function makeAutoMsg(trip) {
    const coopName = (trip && (trip.coop || trip.cooperative)) || (window.db && window.db.user && window.db.user.coop) || "Koperativa";
    const limitTime = minus20Min(trip && trip.time);
    return "faly miarahaba anao izay eo amin’ny " + coopName + " , aza tara ianao fa amin’ny " + limitTime + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  }

  // Fanoloana tanteraka ny bookingForm mba hisy:
  // - Isan'ny mpandeha (raha > 1 dia manokatra seza hifidianana ny ambiny)
  // - Tapadalana + toerana + sarandalana azo ovaina
  // - P.A. (tonga any vao mandoa vola)
  window.bookingForm = function bookingForm(t, existingDialog) {
    if (!t) return;
    window.currentTripId = t.id;
    let seats = (Array.isArray(window.selecting) ? window.selecting : []).map(Number).filter(n => n > 0).sort((a, b) => a - b);
    if (!seats.length) return;
    const baseFare = Number(t.fare || 0);
    const defaultTotal = baseFare * seats.length;
    const isPassenger = window.db && window.db.user && window.db.user.role === "passenger";
    const defName = isPassenger ? (window.db.user.name || "") : "";
    const defPhone = isPassenger ? (window.db.user.phone || "") : "";

    const html = \`
      <form id="bf" style="display:flex;flex-direction:column;gap:10px;">
        <div class="notice" id="bf-seat-summary">
          Seza voafidy: <b>\${seats.join(", ")}</b> (<span id="bf-seat-count">\${seats.length}</span> seza) ·
          <button type="button" id="bf-pick-more" class="btn sm" style="margin-left:6px;padding:4px 8px;border-radius:6px;border:1px solid #94a3b8;background:#f8fafc;cursor:pointer;">+ Hanampy / Hanova seza</button>
        </div>

        <div class="field">
          <label>Isan'ny mpandeha (raha mihoatra ny 1 dia mifidy seza ambiny)</label>
          <input type="number" id="bf-pax-count" name="paxCount" min="1" max="\${t.seats || 40}" value="\${seats.length}" required>
          <div id="bf-pax-hint" style="font-size:12px;color:#b45309;margin-top:4px;display:none;"></div>
        </div>

        <div class="field">
          <label>Anaran'ny mpandeha</label>
          <input name="name" id="bf-name" value="\${String(defName).replace(/"/g, "&quot;")}" placeholder="Anarana feno" required>
        </div>

        <div class="field">
          <label>Laharana finday</label>
          <input name="phone" id="bf-phone" value="\${String(defPhone).replace(/"/g, "&quot;")}" placeholder="034 xx xxx xx" required>
        </div>

        <div class="field">
          <label>Karazana dia (Toerana hialana)</label>
          <select name="stopType" id="bf-stoptype">
            <option value="directe">Directe (\${t.to || "Hatramin'ny farany"})</option>
            <option value="tapadalana">Tapadalana (Miala eny an-dalana)</option>
          </select>
        </div>

        <div class="field" id="bf-stopplace-wrap" style="display:none;">
          <label>Toerana handehanany / hialany (Tapadalana)</label>
          <input name="stopPlace" id="bf-stopplace" placeholder="Ohatra: Antsirabe, Ambositra...">
        </div>

        <div class="field">
          <label>Sarandalana isaky ny olona (Ar) — azo ovaina raha tapadalana</label>
          <input type="number" name="customFare" id="bf-unit-fare" min="0" value="\${baseFare}">
        </div>

        <div class="field">
          <label>Fandoavana sarandalana</label>
          <select name="payMode" id="bf-paymode">
            <option value="voaloa">Efa mandoa vola (Voaloa / Avance)</option>
            <option value="PA">P.A. (Tonga any vao mandoa vola)</option>
          </select>
        </div>

        <div class="field" id="bf-paid-wrap">
          <label>Vola voaloa (Ar) — Fitambarany: <b id="bf-total-label">\${defaultTotal}</b> Ar</label>
          <input type="number" name="paid" id="bf-paid" min="0" value="\${isPassenger ? 0 : defaultTotal}">
        </div>

        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px;">
          <button type="button" data-close style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;">Fermer</button>
          <button type="submit" id="bf-submit" style="padding:8px 16px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">Valider</button>
        </div>
      </form>
    \`;

    if (typeof window.modal === "function") {
      window.modal("Famandrihan-toerana (" + (t.from || "") + " → " + (t.to || "") + ")", html);
    }

    const paxInput = document.getElementById("bf-pax-count");
    const paxHint = document.getElementById("bf-pax-hint");
    const stopTypeEl = document.getElementById("bf-stoptype");
    const stopWrap = document.getElementById("bf-stopplace-wrap");
    const unitFareEl = document.getElementById("bf-unit-fare");
    const payModeEl = document.getElementById("bf-paymode");
    const paidWrap = document.getElementById("bf-paid-wrap");
    const paidEl = document.getElementById("bf-paid");
    const totalLbl = document.getElementById("bf-total-label");
    const pickMoreBtn = document.getElementById("bf-pick-more");

    function recalc() {
      const nSeats = (window.selecting || []).length || 1;
      const uFare = Math.max(0, Number(unitFareEl.value || 0));
      const tot = uFare * nSeats;
      if (totalLbl) totalLbl.textContent = String(tot);
      if (payModeEl.value === "PA") {
        paidWrap.style.display = "none";
        paidEl.value = "0";
      } else {
        paidWrap.style.display = "block";
        if (!isPassenger) paidEl.value = String(tot);
      }
    }

    function openSeatSelectorForRemaining(targetCount) {
      window.targetPassengerCount = targetCount;
      const dlg = document.getElementById("modal");
      if (dlg && typeof dlg.close === "function") {
        try { dlg.close(); } catch (_) {}
        dlg.removeAttribute("open");
      }
      if (typeof window.toast === "function") {
        const rem = Math.max(0, targetCount - (window.selecting || []).length);
        window.toast("Safidio eo amin'ny seza ny toerana " + rem + " ambiny (total " + targetCount + ").");
      }
    }

    if (paxInput) {
      paxInput.onchange = paxInput.oninput = () => {
        const wanted = Math.max(1, Number(paxInput.value || 1));
        const cur = (window.selecting || []).length;
        if (wanted > cur) {
          const rem = wanted - cur;
          paxHint.style.display = "block";
          paxHint.textContent = "Mila mifidy seza " + rem + " ambiny ianao. Misokatra hoazy ny seza...";
          setTimeout(() => openSeatSelectorForRemaining(wanted), 250);
        } else {
          paxHint.style.display = "none";
          if (wanted < cur) {
            window.selecting = window.selecting.slice(0, wanted);
            document.getElementById("bf-seat-count").textContent = String(wanted);
          }
          recalc();
        }
      };
    }

    if (pickMoreBtn) {
      pickMoreBtn.onclick = () => {
        const wanted = Math.max(Number(paxInput.value || 1), (window.selecting || []).length + 1);
        openSeatSelectorForRemaining(wanted);
      };
    }

    if (stopTypeEl) {
      stopTypeEl.onchange = () => {
        const isTapa = stopTypeEl.value === "tapadalana";
        stopWrap.style.display = isTapa ? "block" : "none";
        recalc();
      };
    }

    if (unitFareEl) unitFareEl.oninput = recalc;
    if (payModeEl) payModeEl.onchange = recalc;
    recalc();

    const form = document.getElementById("bf");
    if (form) {
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const chosenSeats = (window.selecting || []).map(Number).sort((a, b) => a - b);
        const wanted = Math.max(1, Number(paxInput.value || chosenSeats.length));
        if (chosenSeats.length < wanted) {
          return openSeatSelectorForRemaining(wanted);
        }
        const payload = {
          name: document.getElementById("bf-name").value.trim(),
          phone: document.getElementById("bf-phone").value.trim(),
          seat: chosenSeats,
          stopType: stopTypeEl.value,
          stopPlace: stopTypeEl.value === "tapadalana" ? document.getElementById("bf-stopplace").value.trim() : "",
          customFare: Math.max(0, Number(unitFareEl.value || 0)),
          payMode: payModeEl.value,
          paid: payModeEl.value === "PA" ? 0 : Math.max(0, Number(paidEl.value || 0))
        };
        try {
          if (window.db && window.db.user && window.db.user.remote && typeof window.apiReq === "function") {
            const res = await window.apiReq("/api/trips/" + encodeURIComponent(t.id) + "/bookings", {
              method: "POST",
              body: JSON.stringify(payload)
            });
            if (res && res.trip) {
              const idx = window.db.trips.findIndex(x => x.id === t.id);
              if (idx >= 0) window.db.trips[idx] = res.trip;
            }
          } else {
            t.bookings = t.bookings || [];
            t.bookings.push({
              id: "R" + Date.now(),
              ...payload,
              count: chosenSeats.length,
              status: isPassenger ? "pending" : "confirmed",
              createdAt: new Date().toISOString()
            });
            if (typeof window.save === "function") window.save(window.db);
          }
          window.selecting = [];
          window.targetPassengerCount = 0;
          const dlg = document.getElementById("modal");
          if (dlg && typeof dlg.close === "function") { try { dlg.close(); } catch (_) {} dlg.removeAttribute("open"); }
          if (typeof window.toast === "function") {
            window.toast(isPassenger ? "Voaray ny fangatahana, miandry fankatoavana guichet." : "Voamarina ny famandrihan-toerana.");
          }
          if (typeof window.openTrip === "function") window.openTrip(t.id);
          else if (typeof window.render === "function") window.render();
        } catch (err) {
          if (typeof window.toast === "function") window.toast(err.message || "Nisy olana tamin'ny famandrihana.");
        }
      };
    }
  };

  // Rehefa mifidy seza fanampiny eo amin'ny sarin'ny seza ka feno ny targetPassengerCount -> misokatra hoazy ny bookingForm
  document.addEventListener("click", function (ev) {
    const seatBtn = ev.target && ev.target.closest ? ev.target.closest("[data-seat]") : null;
    if (!seatBtn) return;
    setTimeout(() => {
      const target = Number(window.targetPassengerCount || 0);
      const curList = Array.isArray(window.selecting) ? window.selecting : [];
      if (target > 1 && curList.length >= target && window.currentTripId) {
        const trip = ((window.db && window.db.trips) || []).find(x => String(x.id) === String(window.currentTripId));
        if (trip) {
          window.targetPassengerCount = 0;
          window.bookingForm(trip);
        }
      }
    }, 30);
  }, false);

  // Fanoloana tanteraka ny occupied(n, tripId):
  // - Mombamomba feno
  // - Modifier (anarana, finday, tapadalana, sarandalana, P.A.)
  // - Appel mivantana, Message mivantana, Message automatique
  window.occupied = function occupied(n, tripId) {
    const t = ((window.db && window.db.trips) || []).find(x => String(x.id) === String(tripId || window.currentTripId));
    if (!t) return;
    const b = (t.bookings || []).find(x => Array.isArray(x.seat) && x.seat.includes(Number(n)) && x.status !== "cancelled");
    if (!b) return;
    const rawPhone = String(b.phone || "").replace(/[^+\\d]/g, "");
    const autoMsg = makeAutoMsg(t);
    const fareShown = b.customFare != null ? b.customFare : (b.paid || t.fare || 0);

    const html = \`
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div class="notice">
          <div><b>Seza #\${b.seat.join(", ")}</b> · Sata: <b>\${b.status === "confirmed" ? "Voamarina" : "Miandry"}</b></div>
          <div>Anarana: <b>\${b.name || "-"}</b></div>
          <div>Finday: <b>\${b.phone || "-"}</b></div>
          <div>Fialana: <b>\${b.stopType || "directe"}</b> \${b.stopPlace ? "(" + b.stopPlace + ")" : ""}</div>
          <div>Fandoavana: <b>\${b.payMode === "PA" ? "P.A. (Tonga any vao mandoa)" : "Voaloa (" + (b.paid || 0) + " Ar)"}</b> · Sarandalana: <b>\${fareShown} Ar</b></div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <a href="tel:\${rawPhone}" style="padding:8px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;">📞 Antso (\${b.phone || ""})</a>
          <a href="sms:\${rawPhone}" style="padding:8px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;">💬 Message</a>
          <a href="sms:\${rawPhone}?body=\${encodeURIComponent(autoMsg)}" style="padding:8px 12px;border-radius:8px;background:#0f766e;color:#fff;text-decoration:none;font-weight:700;">⚡ Message automatique</a>
          <button type="button" id="occ-toggle-edit" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:700;cursor:pointer;">✏️ Modifier</button>
          \${b.status === "pending" ? '<button type="button" id="occ-confirm-btn" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:700;cursor:pointer;">✅ Mankatoa (Confirmer)</button>' : ""}
        </div>

        <div style="font-size:12px;background:#f1f5f9;padding:8px;border-radius:8px;color:#334155;">
          <b>Hafatra automatique:</b> "\${autoMsg}"
        </div>

        <form id="occ-edit-form" style="display:none;flex-direction:column;gap:8px;border-top:1px solid #e2e8f0;padding-top:10px;">
          <div class="field"><label>Anarana</label><input id="occ-name" value="\${String(b.name || "").replace(/"/g, "&quot;")}" required></div>
          <div class="field"><label>Finday</label><input id="occ-phone" value="\${String(b.phone || "").replace(/"/g, "&quot;")}" required></div>
          <div class="field">
            <label>Toerana hialana</label>
            <select id="occ-stoptype">
              <option value="directe" \${b.stopType !== "tapadalana" ? "selected" : ""}>Directe</option>
              <option value="tapadalana" \${b.stopType === "tapadalana" ? "selected" : ""}>Tapadalana</option>
            </select>
          </div>
          <div class="field"><label>Toerana (raha tapadalana)</label><input id="occ-stopplace" value="\${String(b.stopPlace || "").replace(/"/g, "&quot;")}"></div>
          <div class="field"><label>Sarandalana (Ar)</label><input type="number" id="occ-fare" value="\${fareShown}"></div>
          <div class="field">
            <label>Fandoavana</label>
            <select id="occ-paymode">
              <option value="voaloa" \${b.payMode !== "PA" ? "selected" : ""}>Efa voaloa</option>
              <option value="PA" \${b.payMode === "PA" ? "selected" : ""}>P.A. (Tonga any vao mandoa)</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="submit" style="padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:700;cursor:pointer;">Valider ny fanovana</button>
          </div>
        </form>
      </div>
    \`;

    if (typeof window.modal === "function") {
      window.modal("Mombamomba ny mpandeha — Seza #" + n, html);
    }

    const toggleBtn = document.getElementById("occ-toggle-edit");
    const editForm = document.getElementById("occ-edit-form");
    if (toggleBtn && editForm) {
      toggleBtn.onclick = () => {
        editForm.style.display = editForm.style.display === "none" ? "flex" : "none";
      };
    }

    const confirmBtn = document.getElementById("occ-confirm-btn");
    if (confirmBtn) {
      confirmBtn.onclick = async () => {
        try {
          if (window.db && window.db.user && window.db.user.remote && typeof window.apiReq === "function") {
            const res = await window.apiReq("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              body: JSON.stringify({ status: "confirmed" })
            });
            if (res && res.trip) {
              const idx = window.db.trips.findIndex(x => x.id === t.id);
              if (idx >= 0) window.db.trips[idx] = res.trip;
            }
          } else {
            b.status = "confirmed";
            if (typeof window.save === "function") window.save(window.db);
          }
          if (typeof window.toast === "function") window.toast("Voamarina ny mpandeha.");
          if (typeof window.openTrip === "function") window.openTrip(t.id);
        } catch (err) {
          if (typeof window.toast === "function") window.toast(err.message || "Tsy tontosa ny fankatoavana.");
        }
      };
    }

    if (editForm) {
      editForm.onsubmit = async (ev) => {
        ev.preventDefault();
        const upd = {
          name: document.getElementById("occ-name").value.trim(),
          phone: document.getElementById("occ-phone").value.trim(),
          stopType: document.getElementById("occ-stoptype").value,
          stopPlace: document.getElementById("occ-stopplace").value.trim(),
          customFare: Math.max(0, Number(document.getElementById("occ-fare").value || 0)),
          payMode: document.getElementById("occ-paymode").value,
          paid: document.getElementById("occ-paymode").value === "PA" ? 0 : Math.max(0, Number(document.getElementById("occ-fare").value || 0)) * (b.seat ? b.seat.length : 1)
        };
        try {
          if (window.db && window.db.user && window.db.user.remote && typeof window.apiReq === "function") {
            const res = await window.apiReq("/api/bookings/" + encodeURIComponent(b.id), {
              method: "PATCH",
              body: JSON.stringify(upd)
            });
            if (res && res.trip) {
              const idx = window.db.trips.findIndex(x => x.id === t.id);
              if (idx >= 0) window.db.trips[idx] = res.trip;
            }
          } else {
            Object.assign(b, upd);
            if (typeof window.save === "function") window.save(window.db);
          }
          if (typeof window.toast === "function") window.toast("Voatahiry ny fanovana.");
          if (typeof window.openTrip === "function") window.openTrip(t.id);
        } catch (err) {
          if (typeof window.toast === "function") window.toast(err.message || "Nisy olana tamin'ny fanovana.");
        }
      };
    }
  };

  // Fankatoavana chauffeur (confirmation chauffeur)
  window.approveDriverAccount = async function (driverId) {
    try {
      if (window.db && window.db.user && window.db.user.remote && typeof window.apiReq === "function") {
        await window.apiReq("/api/guichet/approve-driver", {
          method: "POST",
          body: JSON.stringify({ id: driverId, approved: true })
        });
      } else if (window.db && Array.isArray(window.db.accounts)) {
        const a = window.db.accounts.find(x => x.id === driverId);
        if (a) a.approved = true;
        if (typeof window.save === "function") window.save(window.db);
      }
      if (typeof window.toast === "function") window.toast("Voamarina / tafiditra ny chauffeur.");
      if (typeof window.openPendingDrivers === "function") window.openPendingDrivers();
    } catch (err) {
      if (typeof window.toast === "function") window.toast(err.message || "Tsy tontosa ny fankatoavana chauffeur.");
    }
  };
})();
`;
  app = app + "\n" + integrationCode;
}

// Ampifandraiso ny bokotra fankatoavana chauffeur ao amin'ny openPendingDrivers raha mampiasa lalana taloha
app = app.replace(/\/api\/accounts\/'\+([^+]+)\+'\/approve/g, "/api/guichet/approve-driver");

fs.writeFileSync("app.js", app, "utf8");
console.log("2/3: Voavao ny app.js.");

// ==========================================
// 3. SW.JS + WWW SYNC
// ==========================================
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
console.log("3/3: Voavao ny sw.js sy www/.");
