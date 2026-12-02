const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/PA \(Payer à l'Arrivée\)/g, "PA (Payer à l\\'Arrivée)");
app = app.replace(/\r?\n?\/\* DIAMORA_RESTORE_TAPADALANA_PA_V16 \*\/[\s\S]*$/m, "").trim();

const v16 = `
/* DIAMORA_RESTORE_TAPADALANA_PA_V16 */
(function () {
  function getDbNow() {
    try { if (typeof db !== "undefined" && db) return db; } catch (_) {}
    return window.db || { trips: [], user: null };
  }

  function saveNow(d) {
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
  }

  function injectTripFieldsIntoForm() {
    const dlg = document.getElementById("modal");
    if (!dlg || !dlg.open) return;
    const form = dlg.querySelector("form");
    if (!form || form.dataset.dmTapadalanaReady === "1") return;
    if (form.id === "dm-pax-booking-form") return;

    const hasPhone = form.querySelector('input[name="phone"], #dm-f-phone');
    const hasPaid = form.querySelector('input[name="paid"], #dm-f-paid');
    if (!hasPhone && !hasPaid) return;

    const d = getDbNow();
    const t = (d.trips || []).find((x) => String(x.id) === String(window.__dmTrip || window.__dmTripId || ""));
    const baseFare = t && Number(t.fare) > 0 ? Number(t.fare) : 0;

    let grid = form.querySelector(".formgrid");
    if (!grid) {
      grid = document.createElement("div");
      grid.className = "formgrid";
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.parentElement) {
        form.insertBefore(grid, submitBtn.parentElement);
      } else {
        form.appendChild(grid);
      }
    }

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
          '<option value="PA">PA (Payer à l\\\'Arrivée)</option>' +
        '</select>' +
      '</div>';

    grid.appendChild(extraWrap);
    form.dataset.dmTapadalanaReady = "1";

    const stopTypeSel = document.getElementById("dm-r-stoptype");
    const stopPlaceWrap = document.getElementById("dm-r-stopplace-wrap");
    const stopPlaceInp = document.getElementById("dm-r-stopplace");
    const fareInp = document.getElementById("dm-r-fare");
    const payModeSel = document.getElementById("dm-r-paymode");
    const paidInp = form.querySelector('input[name="paid"]');

    function syncPaymentAndFare() {
      const isTap = stopTypeSel.value === "tapadalana";
      stopPlaceWrap.style.display = isTap ? "flex" : "none";
      if (!isTap) stopPlaceInp.value = "";

      const paxCount = Math.max(1, Number(window.__dmPax || (Array.isArray(window.__dmSeats) && window.__dmSeats.length) || 1));
      const fareVal = Math.max(0, Number(fareInp.value || 0));

      if (payModeSel.value === "PA") {
        if (paidInp) {
          paidInp.value = "0";
          paidInp.readOnly = true;
          if (paidInp.parentElement) paidInp.parentElement.style.opacity = "0.65";
        }
      } else {
        if (paidInp) {
          paidInp.readOnly = false;
          if (paidInp.parentElement) paidInp.parentElement.style.opacity = "1";
          paidInp.value = String(fareVal * paxCount);
        }
      }
    }

    stopTypeSel.onchange = syncPaymentAndFare;
    fareInp.oninput = syncPaymentAndFare;
    payModeSel.onchange = syncPaymentAndFare;

    form.addEventListener("submit", function () {
      const d2 = getDbNow();
      const t2 = (d2.trips || []).find((x) => String(x.id) === String(window.__dmTrip || window.__dmTripId || ""));
      if (!t2 || !Array.isArray(t2.bookings) || !t2.bookings.length) return;
      setTimeout(() => {
        const lastB = t2.bookings[t2.bookings.length - 1];
        if (!lastB) return;
        lastB.stopType = stopTypeSel.value;
        lastB.stopPlace = stopTypeSel.value === "tapadalana" ? stopPlaceInp.value.trim() : "";
        lastB.payMode = payModeSel.value;
        lastB.customFare = Math.max(0, Number(fareInp.value || 0));
        if (payModeSel.value === "PA") {
          lastB.paid = 0;
        } else if (paidInp) {
          lastB.paid = Math.max(0, Number(paidInp.value || 0));
        }
        saveNow(d2);
      }, 60);
    }, true);
  }

  const obs = new MutationObserver(() => injectTripFieldsIntoForm());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") injectTripFieldsIntoForm();
  else document.addEventListener("DOMContentLoaded", injectTripFieldsIntoForm);
})();
`;

app = app + "\n" + v16 + "\n";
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
console.log("Voavaha ny SyntaxError Arrivée ary voatahiry madio.");
