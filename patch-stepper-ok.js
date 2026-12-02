const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\/\* DIAMORA_ADD_OK_BTN_ONLY \*\/[\s\S]*$/m, "").trim();
app = app.replace(/\/\* DIAMORA_STEPPER_OK_DIRECT_SEATS \*\/[\s\S]*$/m, "").trim();

const patch = `
/* DIAMORA_STEPPER_OK_DIRECT_SEATS */
(function () {
  if (!Array.isArray(window.__dmSeats)) window.__dmSeats = [];
  if (typeof window.__dmPax !== "number") window.__dmPax = 1;
  if (typeof window.__dmNeedExtra !== "boolean") window.__dmNeedExtra = false;
  if (typeof window.__dmTrip === "undefined") window.__dmTrip = null;

  function notify(msg) {
    try { if (typeof toast === "function") { toast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(msg); return; } } catch (_) {}
  }

  function closeModalDirect(dlg) {
    const target = dlg || document.getElementById("modal") || document.querySelector("dialog, .modal");
    if (!target) return;
    try { if (typeof target.close === "function" && target.open) target.close(); } catch (_) {}
    target.removeAttribute("open");
    target.classList.remove("open", "active", "show");
  }

  function extractSeatNum(el) {
    if (!el) return NaN;
    const a = el.getAttribute("data-seat");
    if (a !== null && a !== "") {
      const m = String(a).match(/\d+/);
      if (m) return Number(m[0]);
    }
    const o = el.getAttribute("data-occupied");
    if (o !== null && o !== "") {
      const m = String(o).match(/\d+/);
      if (m) return Number(m[0]);
    }
    const t = String(el.textContent || "").trim();
    const m2 = t.match(/\d+/);
    return m2 ? Number(m2[0]) : NaN;
  }

  function readPaxFromModal(dlg) {
    if (dlg) {
      const numEl = dlg.querySelector("#dm-p-num, [data-pax], .pax-count, .qty");
      if (numEl) {
        const n = Number(String(numEl.textContent || numEl.value || "").replace(/[^\d]/g, ""));
        if (n >= 1) return n;
      }
    }
    return Math.max(1, Number(window.__dmPax || 1));
  }

  function attachOkButton() {
    const dlg = document.getElementById("modal") || document.querySelector("dialog, .modal");
    if (!dlg) return;
    if (dlg.querySelector("#dm-ok-btn")) return;

    const btns = Array.from(dlg.querySelectorAll("button"));
    const plusBtn = btns.find((b) => (b.textContent || "").trim() === "+");
    const minusBtn = btns.find((b) => (b.textContent || "").trim() === "-");
    if (!plusBtn && !minusBtn) return;

    const anchor = plusBtn || minusBtn;
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.id = "dm-ok-btn";
    okBtn.textContent = "OK";
    okBtn.style.cssText =
      "margin-left:8px;padding:6px 14px;border-radius:8px;border:0;" +
      "background:#2563eb;color:#ffffff;font-weight:700;cursor:pointer;";

    okBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      const paxNow = readPaxFromModal(dlg);
      window.__dmPax = paxNow;
      const currentSeats = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
      const rem = paxNow - currentSeats.length;
      if (rem > 0) {
        window.__dmNeedExtra = true;
        closeModalDirect(dlg);
        notify("Safidio eo amin'ny seza ny toerana " + rem + " ambiny.");
      } else {
        window.__dmNeedExtra = false;
        closeModalDirect(dlg);
      }
    });

    anchor.insertAdjacentElement("afterend", okBtn);
  }

  document.addEventListener("click", function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!btn || btn.id === "dm-ok-btn") return;
    const txt = (btn.textContent || "").trim();
    if (txt === "+" || txt === "-") {
      setTimeout(() => {
        const dlg = btn.closest("dialog, .modal, #modal") || document.getElementById("modal");
        window.__dmPax = readPaxFromModal(dlg);
        attachOkButton();
      }, 20);
    }
  }, true);

  document.addEventListener("click", function (ev) {
    if (!window.__dmNeedExtra) return;
    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-occupied], [data-seat], .seat") : null;
    if (!seatEl || seatEl.classList.contains("driver") || seatEl.dataset.dmDriver) return;

    const occVal = seatEl.getAttribute("data-occupied");
    if (occVal !== null && occVal !== "") return;

    const seatNum = extractSeatNum(seatEl);
    if (!seatNum || Number.isNaN(seatNum)) return;

    ev.preventDefault();
    ev.stopPropagation();
    ev.stopImmediatePropagation();

    const seats = Array.isArray(window.__dmSeats) ? [...window.__dmSeats] : [];
    if (seatNum !== seats[0]) {
      const idx = seats.indexOf(seatNum);
      if (idx > 0) seats.splice(idx, 1);
      else if (seats.length < window.__dmPax) seats.push(seatNum);
    }
    window.__dmSeats = seats;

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
      notify("Voafidy ny seza " + seatNum + ". Mbola mila seza " + rem + " ambiny.");
    }
  }, true);

  const obs = new MutationObserver(attachOkButton);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") attachOkButton();
  else document.addEventListener("DOMContentLoaded", attachOkButton);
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
console.log("Vita: - mampidina, + mampiakatra, OK manidy mivantana ary hifidy ny seza ambiny.");
