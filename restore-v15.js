const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// 1. Esorina ny ampahany ambony (DIAMORA_PAX_STEPPER_MODAL_V5) raha mbola ao
app = app.replace(/\r?\n?\/\* DIAMORA_PAX_STEPPER_MODAL_V5 \*\/[\s\S]*?(?=\r?\n\/\* DIAMORA_SEAT_GRID_4COL_V7 \*\/|\r?\n\/\* DIAMORA_CLEAN_PAX_OK_EXTRA_V15 \*\/)/m, "");

// 2. Raha efa voafafa ny DIAMORA_CLEAN_PAX_OK_EXTRA_V15 dia averina apetraka madio eo amin'ny farany
if (!app.includes("DIAMORA_CLEAN_PAX_OK_EXTRA_V15")) {
  const v15 = `
/* DIAMORA_CLEAN_PAX_OK_EXTRA_V15 */
(function () {
  if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
  if (typeof window.__dmPax !== "number") window.__dmPax = 1;
  if (typeof window.__dmNeedExtra !== "boolean") window.__dmNeedExtra = false;
  if (typeof window.__dmTrip === "undefined") window.__dmTrip = null;

  function getDbRef() {
    try { if (typeof db !== "undefined" && db) return db; } catch (_) {}
    return window.db || { trips: [] };
  }

  function toastSafe(msg) {
    try { if (typeof toast === "function") { toast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(msg); return; } } catch (_) {}
  }

  function closeModalNow() {
    const dlg = document.getElementById("modal");
    if (!dlg) return;
    try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
    dlg.removeAttribute("open");
    dlg.classList.remove("open", "active", "show");
  }

  function getSeatNum(el) {
    if (!el) return NaN;
    const occ = el.getAttribute("data-occupied");
    if (occ !== null && occ !== "") {
      const m = String(occ).match(/\\d+/);
      if (m) return Number(m[0]);
    }
    const ds = el.getAttribute("data-seat");
    if (ds !== null && ds !== "") {
      const m = String(ds).match(/\\d+/);
      if (m) return Number(m[0]);
    }
    const firstLine = String(el.textContent || "").trim().split(/\\s+/)[0] || "";
    const m2 = firstLine.match(/\\d+/);
    return m2 ? Number(m2[0]) : NaN;
  }

  function openTripSeatsNow(tripId) {
    const tid = tripId || window.__dmTrip;
    if (!tid) return;
    try { if (typeof openTrip === "function") { openTrip(tid); return; } } catch (_) {}
    try { if (typeof window.openTrip === "function") { window.openTrip(tid); } } catch (_) {}
  }

  function enhanceModalStepper() {
    const dlg = document.getElementById("modal");
    if (!dlg || !dlg.open) return;
    const form = dlg.querySelector("form");
    if (!form || form.dataset.dmStepperReady === "1") return;

    const d = getDbRef();
    const t = (d.trips || []).find((x) => String(x.id) === String(window.__dmTrip));
    const maxSeats = t && Number(t.seats) > 0 ? Number(t.seats) : 50;

    if (!Array.isArray(window.__dmSeats) || !window.__dmSeats.length) {
      if (typeof selecting !== "undefined" && Array.isArray(selecting) && selecting.length) {
        window.__dmSeats = selecting.map(Number).filter((n) => n > 0);
      }
    }

    let pax = Math.max(1, Number(window.__dmPax || window.__dmSeats.length || 1));
    window.__dmPax = pax;

    const bar = document.createElement("div");
    bar.id = "dm-pax-bar";
    bar.style.cssText =
      "display:flex;align-items:center;gap:8px;margin-bottom:12px;padding:8px 10px;" +
      "border:1px solid #dbece1;border-radius:10px;background:#f6f8f6;flex-wrap:wrap;";

    const lbl = document.createElement("span");
    lbl.style.cssText = "font-size:12px;font-weight:700;color:#315945;margin-right:4px;";
    lbl.textContent = "Isan'ny mpandeha:";

    const decBtn = document.createElement("button");
    decBtn.type = "button";
    decBtn.id = "dm-btn-dec";
    decBtn.textContent = "-";
    decBtn.style.cssText =
      "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;font-size:16px;";

    const valSpan = document.createElement("span");
    valSpan.id = "dm-btn-val";
    valSpan.textContent = String(pax);
    valSpan.style.cssText = "min-width:24px;text-align:center;font-weight:800;font-size:15px;";

    const incBtn = document.createElement("button");
    incBtn.type = "button";
    incBtn.id = "dm-btn-inc";
    incBtn.textContent = "+";
    incBtn.style.cssText =
      "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;font-size:16px;";

    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.id = "dm-btn-ok";
    okBtn.textContent = "OK";
    okBtn.style.cssText =
      "padding:6px 14px;border-radius:8px;background:#176b52;color:#fff;font-weight:700;font-size:13px;";

    const infoSpan = document.createElement("span");
    infoSpan.id = "dm-btn-info";
    infoSpan.style.cssText = "font-size:12px;color:#51615a;";

    function syncInfo() {
      valSpan.textContent = String(pax);
      const picked = Array.isArray(window.__dmSeats) ? window.__dmSeats.length : 0;
      const rem = pax - picked;
      infoSpan.textContent = rem > 0 ? "Seza: " + window.__dmSeats.join(", ") + " (ambiny: " + rem + ")" : "Seza: " + window.__dmSeats.join(", ");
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
      syncInfo();
    };

    incBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      pax = Math.min(maxSeats, pax + 1);
      window.__dmPax = pax;
      syncInfo();
    };

    okBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.__dmPax = pax;
      const picked = Array.isArray(window.__dmSeats) ? window.__dmSeats.length : 0;
      const rem = pax - picked;
      if (rem > 0) {
        window.__dmNeedExtra = true;
        closeModalNow();
        openTripSeatsNow(window.__dmTrip);
        toastSafe("Safidio ny seza " + rem + " ambiny eo amin'ny fiara.");
      } else {
        window.__dmNeedExtra = false;
        closeModalNow();
      }
    };

    syncInfo();
    bar.append(lbl, decBtn, valSpan, incBtn, okBtn, infoSpan);
    form.insertBefore(bar, form.firstChild);
    form.dataset.dmStepperReady = "1";
  }

  document.addEventListener("click", function (ev) {
    const tripBtn = ev.target && ev.target.closest ? ev.target.closest("[data-trip]") : null;
    if (tripBtn && tripBtn.dataset.trip) {
      window.__dmTrip = tripBtn.dataset.trip;
    }

    if (!window.__dmNeedExtra) return;

    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-seat], [data-occupied], .seat") : null;
    if (!seatEl || seatEl.classList.contains("driver")) return;

    const occ = seatEl.getAttribute("data-occupied");
    if (occ !== null && occ !== "") return;

    const num = getSeatNum(seatEl);
    if (!num || Number.isNaN(num)) return;

    ev.preventDefault();
    ev.stopPropagation();
    ev.stopImmediatePropagation();

    const cur = Array.isArray(window.__dmSeats) ? window.__dmSeats.slice() : [];
    if (!cur.includes(num) && cur.length < window.__dmPax) {
      cur.push(num);
    }
    window.__dmSeats = cur;
    try { if (typeof selecting !== "undefined") selecting = cur.slice(); } catch (_) {}

    seatEl.classList.add("waiting");
    seatEl.style.backgroundColor = "#22c55e";
    seatEl.style.color = "#fff";

    const rem = window.__dmPax - window.__dmSeats.length;
    if (rem <= 0) {
      window.__dmNeedExtra = false;
      openTripSeatsNow(window.__dmTrip);
      setTimeout(() => {
        const mainOk = document.getElementById("modalok");
        if (mainOk && typeof bookingForm === "function") {
          const d = getDbRef();
          const t = (d.trips || []).find((x) => String(x.id) === String(window.__dmTrip));
          const dlg = document.getElementById("modal");
          if (t && dlg) {
            try { selecting = window.__dmSeats.slice(); } catch (_) {}
            bookingForm(t, dlg);
          }
        }
      }, 40);
    } else {
      toastSafe("Voafidy ny seza " + num + ". Mbola mila seza " + rem + " ambiny.");
    }
  }, true);

  const obs = new MutationObserver(() => enhanceModalStepper());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") enhanceModalStepper();
  else document.addEventListener("DOMContentLoaded", enhanceModalStepper);
})();
`;
  app = app.trim() + "\n" + v15 + "\n";
}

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
console.log("Voaverina ny DIAMORA_CLEAN_PAX_OK_EXTRA_V15 ary voafafa ny DIAMORA_PAX_STEPPER_MODAL_V5.");
