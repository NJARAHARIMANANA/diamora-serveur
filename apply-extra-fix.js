const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/^\s*\.\.\.\s*$/gm, "");
app = app.replace(/\/\* DIAMORA_(?:EXTRA_SEATS_FIX_V12|PICK_EXTRA_ONLY_NO_NEW_SHEET_V13|PICK_EXTRA_ONLY_V14) \*\/[\s\S]*$/m, "").trim();

const patch = `
/* DIAMORA_PICK_EXTRA_ONLY_V14 */
(function () {
  if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
  if (typeof window.__dmPax !== "number") window.__dmPax = 1;
  if (typeof window.__dmNeedExtra !== "boolean") window.__dmNeedExtra = false;
  if (typeof window.__dmTrip === "undefined") window.__dmTrip = null;
  if (typeof window.__dmDraft === "undefined") window.__dmDraft = null;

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

  function notify(msg) {
    try { if (typeof toast === "function") { toast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(msg); return; } } catch (_) {}
  }

  function closeDlg() {
    const dlg = document.getElementById("modal");
    if (!dlg) return;
    try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
    dlg.removeAttribute("open");
    dlg.classList.remove("open", "active", "show");
  }

  function extractSeatNumber(seatEl) {
    if (!seatEl) return NaN;
    const rawAttr = seatEl.getAttribute("data-seat");
    if (rawAttr !== null && rawAttr !== "") {
      const m = String(rawAttr).match(/\d+/);
      if (m) return Number(m[0]);
    }
    const rawOcc = seatEl.getAttribute("data-occupied");
    if (rawOcc !== null && rawOcc !== "") {
      const m = String(rawOcc).match(/\d+/);
      if (m) return Number(m[0]);
    }
    const txt = String(seatEl.textContent || "").trim();
    const mTxt = txt.match(/\d+/);
    return mTxt ? Number(mTxt[0]) : NaN;
  }

  function paintSelectedSeats() {
    const selected = Array.isArray(window.__dmSeats) ? window.__dmSeats.map(Number) : [];
    const primarySeat = selected.length ? selected[0] : null;
    const extraSeats = selected.slice(1);

    document.querySelectorAll("[data-seat], .seat").forEach((el) => {
      if (el.classList.contains("driver") || el.dataset.dmDriver) return;
      const occVal = el.getAttribute("data-occupied");
      if (occVal !== null && occVal !== "") return;

      const num = extractSeatNumber(el);
      if (!num || Number.isNaN(num)) return;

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

  document.addEventListener("click", function (ev) {
    if (!window.__dmNeedExtra) return;
    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-occupied], [data-seat], .seat") : null;
    if (!seatEl || seatEl.classList.contains("driver") || seatEl.dataset.dmDriver) return;

    const occVal = seatEl.getAttribute("data-occupied");
    const isOccupied = occVal !== null && occVal !== "";
    const seatNum = extractSeatNumber(seatEl);
    if (!seatNum || Number.isNaN(seatNum)) return;

    ev.preventDefault();
    ev.stopPropagation();
    ev.stopImmediatePropagation();

    if (isOccupied) return;

    const current = Array.isArray(window.__dmSeats) ? [...window.__dmSeats] : [];
    if (seatNum !== current[0]) {
      const idx = current.indexOf(seatNum);
      if (idx > 0) {
        current.splice(idx, 1);
      } else if (current.length < window.__dmPax) {
        current.push(seatNum);
      }
    }
    window.__dmSeats = current;
    paintSelectedSeats();

    const rem = window.__dmPax - window.__dmSeats.length;
    if (rem <= 0) {
      window.__dmNeedExtra = false;
      const tid =
        seatEl.getAttribute("data-trip") ||
        (seatEl.closest("[data-trip]") && seatEl.closest("[data-trip]").getAttribute("data-trip")) ||
        window.__dmTrip;
      if (typeof window.openReservationForm === "function") {
        window.openReservationForm(tid, window.__dmSeats);
      }
    } else {
      notify("Voafidy ny seza " + seatNum + " (maitso). Mbola mila seza " + rem + " ambiny.");
    }
  }, true);

  document.addEventListener("click", function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest("#dm-p-ok") : null;
    if (!btn) return;
    const paxVal = Math.max(1, Number(window.__dmPax || 1));
    const seatsArr = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
    if (seatsArr.length < paxVal) {
      window.__dmNeedExtra = true;
      closeDlg();
    }
  }, true);

  setInterval(paintSelectedSeats, 250);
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
console.log("Voavaha sy voapetraka madio ny fanitsiana seza fanampiny.");
