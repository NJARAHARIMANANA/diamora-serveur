const fs = require("fs");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_SINGLE_PAX_FICHE_SYNC_V22 \*\/[\s\S]*$/m, "").trim();

const v22 = `
/* DIAMORA_SINGLE_PAX_FICHE_SYNC_V22 */
(function () {
  function syncSinglePassengerOnFiche() {
    const dlg = document.getElementById("modal");
    const form = dlg && dlg.open ? dlg.querySelector("form") : null;
    if (!form) return;

    const paxInp = form.querySelector('#dm-pax-count, #paxCount, input[name="pax"], input[name="passengerCount"], input[name="passengers"]');
    const valEl = form.querySelector("#dm-btn-val, #dm-pax-value, .dm-pax-value");
    let pax = 1;
    if (paxInp && paxInp.value) {
      const n = parseInt(paxInp.value, 10);
      if (Number.isFinite(n) && n >= 1) pax = n;
    } else if (valEl && valEl.textContent) {
      const n2 = parseInt(valEl.textContent, 10);
      if (Number.isFinite(n2) && n2 >= 1) pax = n2;
    }

    if (pax === 1) {
      window.__dmPax = 1;
      window.__dmNeedExtra = false;
      try {
        if (typeof selecting !== "undefined" && Array.isArray(selecting) && selecting.length > 1) {
          selecting = selecting.slice(0, 1);
        }
      } catch (_) {}
      if (Array.isArray(window.__dmSeats) && window.__dmSeats.length > 1) {
        window.__dmSeats = window.__dmSeats.slice(0, 1);
      }

      const seatInp = form.querySelector('#dm-f-seat, input[name="seat"], input[name="seats"]');
      if (seatInp && seatInp.value && seatInp.value.includes(",")) {
        seatInp.value = seatInp.value.split(",")[0].trim();
        seatInp.dispatchEvent(new Event("input", { bubbles: true }));
        seatInp.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  }

  document.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("#dm-btn-ok, [data-dm-pax-ok], #dm-btn-dec, #dm-btn-inc") : null;
    if (!btn) return;
    setTimeout(syncSinglePassengerOnFiche, 15);
  }, true);

  const obs = new MutationObserver(syncSinglePassengerOnFiche);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") syncSinglePassengerOnFiche();
  else document.addEventListener("DOMContentLoaded", syncSinglePassengerOnFiche);
})();
`;

fs.writeFileSync("app.js", app + "\n" + v22.trim() + "\n", "utf8");
console.log("OK_SINGLE_PAX_FICHE_SYNC_V22");
