const fs = require("fs");

let code = fs.readFileSync("app.js.bak-clean", "utf8");

// Esory ny patch miverimberina tany ambany izay mampiseho isan'ny mpandeha / tapadalana ivelan'ny #bf
code = code.replace(/\r?\n?\/\* DIAMORA_CLEAN_PAX_OK_EXTRA_V15 \*\/[\s\S]*$/m, "").trim();

const cleanFicheOnlyBlock = `
/* DIAMORA_FICHE_ONLY_PAX_AND_TAPADALANA */
(function () {
  function getTripById(id) {
    const d = (typeof db !== "undefined" && db) ? db : (window.db || { trips: [] });
    return (d.trips || []).find((x) => String(x.id) === String(id)) || null;
  }

  function enhanceFicheMpandeha() {
    const dlg = document.getElementById("modal");
    if (!dlg || !dlg.open) return;

    // Fiche mpandeha irery ihany (#bf), tsy amin'ny form hafa
    const form = dlg.querySelector("form#bf");
    if (!form) return;

    const titleEl = dlg.querySelector("#mtitle, .mhead h2, .mhead h3, h2, h3");
    const titleTxt = ((titleEl && titleEl.textContent) || "").toLowerCase();
    if (titleTxt && !titleTxt.includes("fiche mpandeha")) return;

    const tripId = window.__dmTrip || window.__dmTripId || (typeof curTripId !== "undefined" ? curTripId : null);
    const t = getTripById(tripId);
    const maxSeats = t && Number(t.seats) > 0 ? Number(t.seats) : 50;
    const baseFare = t && Number(t.fare) > 0 ? Number(t.fare) : 0;

    if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
    if (!window.__dmSeats.length && typeof selecting !== "undefined" && Array.isArray(selecting)) {
      window.__dmSeats = selecting.slice();
    }

    let pax = Math.max(1, Number(window.__dmPax || window.__dmSeats.length || 1));
    window.__dmPax = pax;

    // 1. Isan'ny mpandeha (-, +, OK) ao anatin'ny #bf irery ihany
    if (!form.querySelector("#dm-pax-bar")) {
      const bar = document.createElement("div");
      bar.id = "dm-pax-bar";
      bar.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:8px 10px;" +
        "border:1px solid #dbece1;border-radius:10px;background:#f6f8f6;flex-wrap:wrap;";

      const lbl = document.createElement("span");
      lbl.textContent = "Isan'ny mpandeha:";
      lbl.style.cssText = "font-size:12px;font-weight:700;color:#315945;";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.textContent = "-";
      decBtn.style.cssText = "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;";

      const valSpan = document.createElement("span");
      valSpan.id = "dm-btn-val";
      valSpan.textContent = String(pax);
      valSpan.style.cssText = "min-width:24px;text-align:center;font-weight:800;";

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.textContent = "+";
      incBtn.style.cssText = "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;";

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.textContent = "OK";
      okBtn.style.cssText = "padding:6px 14px;border-radius:8px;background:#176b52;color:#fff;font-weight:700;border:0;";

      const infoSpan = document.createElement("span");
      infoSpan.id = "dm-btn-info";
      infoSpan.style.cssText = "font-size:12px;color:#51615a;";

      function refreshBar() {
        valSpan.textContent = String(pax);
        const curSeats = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
        const rem = pax - curSeats.length;
        infoSpan.textContent =
          rem > 0
            ? "Seza: " + curSeats.join(", ") + " (ambiny: " + rem + ")"
            : "Seza: " + curSeats.join(", ");
      }

      decBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        pax = Math.max(1, pax - 1);
        window.__dmPax = pax;
        if (Array.isArray(window.__dmSeats) && window.__dmSeats.length > pax) {
          window.__dmSeats = window.__dmSeats.slice(0, pax);
          try { if (typeof selecting !== "undefined") selecting = window.__dmSeats.slice(); } catch (_) {}
        }
        refreshBar();
      };

      incBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        pax = Math.min(maxSeats, pax + 1);
        window.__dmPax = pax;
        refreshBar();
      };

      okBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.__dmPax = pax;
        const curSeats = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
        const rem = pax - curSeats.length;
        if (rem > 0 && tripId) {
          window.__dmNeedExtra = true;
          try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
          try { if (typeof openTrip === "function") openTrip(tripId); } catch (_) {}
        } else {
          window.__dmNeedExtra = false;
          refreshBar();
        }
      };

      refreshBar();
      bar.append(lbl, decBtn, valSpan, incBtn, okBtn, infoSpan);
      form.insertBefore(bar, form.firstChild);
    }

    // 2. Tapadalana, toerana hialana, sarandalana, fandoavam-bola ao anatin'ny #bf irery ihany
    if (!form.querySelector("#dm-extra-trip-fields")) {
      const grid = form.querySelector(".formgrid") || form;
      const extraWrap = document.createElement("div");
      extraWrap.id = "dm-extra-trip-fields";
      extraWrap.className = "wide";
      extraWrap.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 12px;";
      extraWrap.innerHTML =
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Karazana dia / Fialana</label>' +
          '<select id="dm-r-stoptype" name="stopType">' +
            '<option value="directe">Directe (' + ((t && t.to) ? String(t.to).replace(/"/g, "&quot;") : "Farany") + ')</option>' +
            '<option value="tapadalana">Tapadalana</option>' +
          '</select>' +
        '</div>' +
        '<div class="field" id="dm-r-stopplace-wrap" style="display:none;margin-bottom:0;">' +
          '<label>Toerana hialana (Tapadalana)</label>' +
          '<input type="text" id="dm-r-stopplace" name="stopPlace" placeholder="Ampidiro ny toerana hialana">' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Sarandalana (Ar)</label>' +
          '<input type="number" id="dm-r-fare" name="customFare" min="0" value="' + baseFare + '">' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Fandoavam-bola</label>' +
          '<select id="dm-r-paymode" name="payMode">' +
            '<option value="voaloa">Efa voaloa</option>' +
            '<option value="PA">PA (Payer à l\'Arrivée)</option>' +
          '</select>' +
        '</div>';
      grid.appendChild(extraWrap);

      const stopTypeSel = form.querySelector("#dm-r-stoptype");
      const stopPlaceWrap = form.querySelector("#dm-r-stopplace-wrap");
      const stopPlaceInp = form.querySelector("#dm-r-stopplace");
      const fareInp = form.querySelector("#dm-r-fare");
      const payModeSel = form.querySelector("#dm-r-paymode");
      const paidInp = form.querySelector('input[name="paid"]');

      function syncFicheCalc() {
        const isTap = stopTypeSel.value === "tapadalana";
        stopPlaceWrap.style.display = isTap ? "block" : "none";
        if (!isTap) stopPlaceInp.value = "";
        const n = Math.max(1, Number(window.__dmPax || 1));
        const fare = Math.max(0, Number(fareInp.value || 0));
        if (payModeSel.value === "PA") {
          if (paidInp) { paidInp.value = "0"; paidInp.readOnly = true; }
        } else if (paidInp) {
          paidInp.readOnly = false;
          paidInp.value = String(fare * n);
        }
      }

      stopTypeSel.onchange = syncFicheCalc;
      fareInp.oninput = syncFicheCalc;
      payModeSel.onchange = syncFicheCalc;
      syncFicheCalc();
    }
  }

  const mo = new MutationObserver(enhanceFicheMpandeha);
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  if (document.readyState !== "loading") enhanceFicheMpandeha();
  else document.addEventListener("DOMContentLoaded", enhanceFicheMpandeha);
})();
`;

fs.writeFileSync("app.js", code + "\n" + cleanFicheOnlyBlock.trim() + "\n", "utf8");
console.log("OK_FICHE_ONLY_CLEANED");
