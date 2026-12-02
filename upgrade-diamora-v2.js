const fs = require("fs");

// 1. Fanavaozana ny server.js: mamela ny driver hanao confirmation / fanavaozana booking & versement
if (fs.existsSync("server.js")) {
  let srv = fs.readFileSync("server.js", "utf8");

  if (!srv.includes("/* DRIVER_CONFIRM_PATCH */")) {
    srv = srv.replace(
      "if(u.role!=='guichet'||!t||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity réservation ity.'});",
      "/* DRIVER_CONFIRM_PATCH */ if(!['guichet','driver','parcelDriver'].includes(u.role)||!t||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity réservation ity.'});"
    );
    srv = srv.replace(
      "if(u.role!=='guichet'||!ownTrip(db,u,t))return send(res,403,{error:'Guichetier ihany no manamarika ny versement.'});",
      "if(!['guichet','driver'].includes(u.role)||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manamarika ny versement ity.'});"
    );
    fs.writeFileSync("server.js", srv, "utf8");
    console.log("Voavao ny server.js (confirmation chauffeur).");
  }
}

// 2. Fanampiana ny rafitra feno ao amin'ny app.js
if (fs.existsSync("app.js")) {
  let app = fs.readFileSync("app.js", "utf8");
  if (!app.includes("/* DIAMORA_FULL_WORKFLOW_V2 */")) {
    const block = `
/* DIAMORA_FULL_WORKFLOW_V2 */
(function () {
  function fmtMinus20Min(timeStr) {
    if (!timeStr || !/^\\d{1,2}:\\d{2}$/.test(String(timeStr).trim())) {
      return "20 min alohan'ny ora hiangana";
    }
    const [h, m] = String(timeStr).trim().split(":").map(Number);
    let mins = h * 60 + m - 20;
    if (mins < 0) mins += 1440;
    const hh = String(Math.floor(mins / 60) % 24).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return hh + "h" + mm;
  }

  window.diaMoraAutoMsg = function (trip, passengerName) {
    const coopName = (trip && (trip.coop || trip.cooperative || trip.from)) || "Koperativa";
    const depMinus20 = fmtMinus20Min(trip && trip.time);
    const who = passengerName ? " " + passengerName : "";
    return "faly miarahaba anao" + who + " izay eo amin’ny " + coopName + " , aza tara ianao fa amin’ny " + depMinus20 + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  };

  window.diaMoraOpenSeatActions = function (tripId, seatNum) {
    const list = (window.db && window.db.trips) || [];
    const t = list.find(x => String(x.id) === String(tripId));
    if (!t) return;
    const b = (t.bookings || []).find(x => Array.isArray(x.seat) && x.seat.includes(Number(seatNum)) && x.status !== "cancelled");
    if (!b) return;
    const cleanPhone = String(b.phone || "").replace(/[^+\\d]/g, "");
    const autoText = window.diaMoraAutoMsg(t, b.name);
    const smsHref = "sms:" + cleanPhone + "?body=" + encodeURIComponent(autoText);
    const telHref = "tel:" + cleanPhone;

    const html = \`
      <div id="dm-seat-panel" style="padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;margin-top:10px;">
        <div><b>Seza #\${seatNum} — \${b.name || "Mpandeha"}</b> (\${b.phone || ""})</div>
        <div style="font-size:13px;color:#475569;margin:6px 0;">
          Fialana: <b>\${b.stopType || "directe"}</b> \${b.stopPlace ? "→ " + b.stopPlace : ""} ·
          Fandoavana: <b>\${b.payMode || "Normal"}</b> ·
          Sarandalana: <b>\${b.customFare != null ? b.customFare : (b.paid || 0)}</b> ·
          Sata: <b>\${b.status || "pending"}</b>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          <a href="\${telHref}" style="padding:8px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:600;">Appel</a>
          <a href="sms:\${cleanPhone}" style="padding:8px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:600;">Message</a>
          <a href="\${smsHref}" style="padding:8px 12px;border-radius:8px;background:#0f766e;color:#fff;text-decoration:none;font-weight:600;">Message automatique</a>
          <button type="button" id="dm-btn-edit-seat" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:600;cursor:pointer;">Modifier</button>
          <button type="button" id="dm-btn-confirm-seat" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:600;cursor:pointer;">Confirmer</button>
        </div>
        <div id="dm-edit-box" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <label>Anarana <input id="dm-ed-name" value="\${b.name || ""}" style="width:100%;"></label>
            <label>Finday <input id="dm-ed-phone" value="\${b.phone || ""}" style="width:100%;"></label>
            <label>Fialana
              <select id="dm-ed-stoptype" style="width:100%;">
                <option value="directe" \${b.stopType !== "tapadalana" ? "selected" : ""}>directe</option>
                <option value="tapadalana" \${b.stopType === "tapadalana" ? "selected" : ""}>tapadalana</option>
              </select>
            </label>
            <label>Toerana hialana <input id="dm-ed-stopplace" value="\${b.stopPlace || ""}" style="width:100%;"></label>
            <label>Fandoavana
              <select id="dm-ed-paymode" style="width:100%;">
                <option value="Normal" \${b.payMode !== "PA" ? "selected" : ""}>Normal</option>
                <option value="PA" \${b.payMode === "PA" ? "selected" : ""}>PA (Payer à l'Arrivée)</option>
              </select>
            </label>
            <label>Sarandalana <input id="dm-ed-fare" type="number" value="\${b.customFare != null ? b.customFare : (b.paid || 0)}" style="width:100%;"></label>
          </div>
          <button type="button" id="dm-btn-save-seat" style="margin-top:8px;padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:600;cursor:pointer;">Valider</button>
        </div>
      </div>
    \`;

    const existing = document.getElementById("dm-seat-panel");
    if (existing) existing.remove();
    const host = document.querySelector("#modal .modalbody") || document.getElementById("modal") || document.body;
    host.insertAdjacentHTML("beforeend", html);

    document.getElementById("dm-btn-edit-seat").onclick = () => {
      const eb = document.getElementById("dm-edit-box");
      if (eb) eb.style.display = eb.style.display === "none" ? "block" : "none";
    };

    document.getElementById("dm-btn-confirm-seat").onclick = async () => {
      b.status = "confirmed";
      b.confirmedAt = new Date().toISOString();
      if (typeof window.save === "function") window.save(window.db);
      if (typeof window.render === "function") window.render();
      window.diaMoraOpenSeatActions(tripId, seatNum);
    };

    document.getElementById("dm-btn-save-seat").onclick = () => {
      b.name = document.getElementById("dm-ed-name").value.trim() || b.name;
      b.phone = document.getElementById("dm-ed-phone").value.trim() || b.phone;
      b.stopType = document.getElementById("dm-ed-stoptype").value;
      b.stopPlace = document.getElementById("dm-ed-stopplace").value.trim();
      b.payMode = document.getElementById("dm-ed-paymode").value;
      const fareVal = Number(document.getElementById("dm-ed-fare").value);
      if (!Number.isNaN(fareVal) && fareVal >= 0) {
        b.customFare = fareVal;
        if (b.payMode !== "PA") b.paid = fareVal;
      }
      if (typeof window.save === "function") window.save(window.db);
      if (typeof window.render === "function") window.render();
      window.diaMoraOpenSeatActions(tripId, seatNum);
    };
  };
})();
`;
    app = app + "\n" + block;
    fs.writeFileSync("app.js", app, "utf8");
    console.log("Voapetraka ao amin'ny app.js ny rafitra feno V2.");
  }
}
