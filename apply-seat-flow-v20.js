const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_SEAT_OK_AUTOCLOSE_V20 \*\/[\s\S]*$/m, "").trim();

const v20 = `
/* DIAMORA_SEAT_OK_AUTOCLOSE_V20 */
(function () {
  const state = {
    paxCount: 1,
    pickedSeats: [],
    seatPickerOpen: false,
    validating: false
  };

  function getPaxInput() {
    return (
      document.querySelector('#dm-pax-count, input[name="pax"], input[name="passengerCount"], input[name="passengers"], input[name="nbPassengers"]') ||
      null
    );
  }

  function getPaxValue() {
    const inp = getPaxInput();
    let n = inp ? parseInt(inp.value, 10) : state.paxCount;
    if (!Number.isFinite(n) || n < 1) n = 1;
    state.paxCount = n;
    return n;
  }

  function setPaxValue(val) {
    const n = Math.max(1, parseInt(val, 10) || 1);
    state.paxCount = n;
    const inp = getPaxInput();
    if (inp) {
      inp.value = String(n);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const label = document.querySelector("#dm-pax-value, .dm-pax-value");
    if (label) label.textContent = String(n);
    return n;
  }

  function findSeatContainer() {
    return (
      document.querySelector("#seatModal, #seat-modal, .seat-modal, [data-seat-picker], #dm-seat-picker, .dm-seat-picker") ||
      document.querySelector("#seatGrid, .seat-grid, #seats, .seats")?.closest(".modal, dialog, .drawer, .panel, .card, section, div") ||
      null
    );
  }

  function openSeatPicker() {
    const targetCount = getPaxValue();
    state.pickedSeats = [];
    state.seatPickerOpen = true;

    const btnSelectors = [
      "[data-open-seats]",
      "#btn-open-seats",
      "#dm-open-seats",
      "button[onclick*='seat']",
      "button[onclick*='Seat']"
    ];
    for (const sel of btnSelectors) {
      const b = document.querySelector(sel);
      if (b && !b.dataset.dmOkBtn) {
        b.click();
        break;
      }
    }

    const container = findSeatContainer();
    if (container) {
      if (typeof container.showModal === "function" && !container.open) {
        try { container.showModal(); } catch (_) {}
      }
      container.style.display = "";
      container.hidden = false;
      container.classList.remove("hidden", "hide", "closed");
      container.setAttribute("data-target-pax", String(targetCount));
    }
  }

  function closeSeatPicker() {
    state.seatPickerOpen = false;
    const container = findSeatContainer();
    if (!container) return;

    if (typeof container.close === "function" && container.open) {
      try { container.close(); } catch (_) {}
    }
    container.removeAttribute("open");
    container.classList.remove("open", "show", "active");
    container.classList.add("hidden");
    container.style.display = "none";

    document.querySelectorAll(".modal-backdrop, .backdrop, #dm-seat-backdrop").forEach((bd) => {
      bd.style.display = "none";
    });
  }

  function runSeatValidation(seats) {
    if (state.validating) return;
    state.validating = true;
    try {
      const pax = getPaxValue();
      const seatStr = seats.join(", ");

      const seatInputs = document.querySelectorAll(
        '#dm-f-seat, input[name="seat"], input[name="seats"], input[name="selectedSeats"], [name="seatNumbers"]'
      );
      seatInputs.forEach((inp) => {
        inp.value = seatStr;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.dispatchEvent(new Event("change", { bubbles: true }));
      });

      const summary = document.querySelector("#dm-seat-summary, .dm-selected-seats");
      if (summary) {
        summary.textContent = "Seza (" + seats.length + "/" + pax + "): " + seatStr;
      }

      if (typeof window.validateSeatSelection === "function") {
        window.validateSeatSelection(seats, pax);
      } else if (typeof window.validateBooking === "function") {
        window.validateBooking({ seats, pax });
      }

      const validateBtn = document.querySelector(
        "#dm-validate-seats, #btn-validate-seats, [data-validate-seats], button[data-action='validate-seats']"
      );
      if (validateBtn) {
        validateBtn.click();
      }

      document.dispatchEvent(
        new CustomEvent("diamora:seats-validated", {
          detail: { seats, pax, valid: seats.length === pax }
        })
      );
    } finally {
      setTimeout(() => { state.validating = false; }, 150);
    }
  }

  function ensurePaxControls() {
    const paxInput = getPaxInput();
    const anchor =
      document.getElementById("dm-pax-bar") ||
      (paxInput ? (paxInput.closest(".field, .form-group, .row, .col, div") || paxInput.parentElement) : null);

    if (!anchor) return;
    if (anchor.querySelector("[data-dm-pax-controls='1']")) return;

    const wrap = document.createElement("div");
    wrap.setAttribute("data-dm-pax-controls", "1");
    wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-top:6px;";

    const minusBtn = document.createElement("button");
    minusBtn.type = "button";
    minusBtn.textContent = "-";
    minusBtn.setAttribute("aria-label", "Ahena isan'ny mpandeha");
    minusBtn.style.cssText = "min-width:34px;height:34px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;font-size:18px;cursor:pointer;";

    const plusBtn = document.createElement("button");
    plusBtn.type = "button";
    plusBtn.textContent = "+";
    plusBtn.setAttribute("aria-label", "Ampitomboy isan'ny mpandeha");
    plusBtn.style.cssText = "min-width:34px;height:34px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:700;font-size:18px;cursor:pointer;";

    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.textContent = "OK";
    okBtn.setAttribute("data-dm-pax-ok", "1");
    okBtn.style.cssText = "padding:0 14px;height:34px;border-radius:8px;border:0;background:#0f766e;color:#fff;font-weight:700;cursor:pointer;";

    minusBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setPaxValue(getPaxValue() - 1);
    });

    plusBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      setPaxValue(getPaxValue() + 1);
    });

    okBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSeatPicker();
    });

    wrap.appendChild(minusBtn);
    wrap.appendChild(plusBtn);
    wrap.appendChild(okBtn);
    anchor.appendChild(wrap);
  }

  function extractSeatId(el) {
    return (
      el.getAttribute("data-seat") ||
      el.getAttribute("data-seat-number") ||
      el.getAttribute("data-num") ||
      (el.textContent || "").trim()
    );
  }

  function isOccupiedSeat(el) {
    return !!(
      el.classList.contains("occupied") ||
      el.classList.contains("taken") ||
      el.classList.contains("booked") ||
      el.getAttribute("aria-disabled") === "true" ||
      el.getAttribute("data-occupied") === "true" ||
      el.getAttribute("data-status") === "occupied" ||
      el.getAttribute("data-status") === "taken"
    );
  }

  function isSelectedSeat(el) {
    return !!(
      el.classList.contains("selected") ||
      el.classList.contains("active") ||
      el.classList.contains("picked") ||
      el.getAttribute("aria-pressed") === "true" ||
      el.getAttribute("data-selected") === "true"
    );
  }

  document.addEventListener(
    "click",
    (e) => {
      const seatEl = e.target.closest(".seat, [data-seat], [data-seat-number], button.seza, .seza");
      if (!seatEl) return;
      if (isOccupiedSeat(seatEl)) return;

      const targetPax = getPaxValue();
      const seatId = extractSeatId(seatEl);

      setTimeout(() => {
        const selectedEls = Array.from(
          document.querySelectorAll(".seat.selected, .seat.active, .seat.picked, [data-seat][aria-pressed='true'], [data-seat][data-selected='true']")
        );
        let seats = selectedEls.map(extractSeatId).filter(Boolean);
        if (!seats.length && seatId) {
          if (isSelectedSeat(seatEl) && !state.pickedSeats.includes(seatId)) {
            state.pickedSeats.push(seatId);
          } else if (!isSelectedSeat(seatEl)) {
            state.pickedSeats = state.pickedSeats.filter((s) => s !== seatId);
          }
          seats = state.pickedSeats.slice(0, targetPax);
        } else {
          seats = seats.slice(0, targetPax);
          state.pickedSeats = seats;
        }

        if (seats.length >= targetPax) {
          closeSeatPicker();
          runSeatValidation(seats.slice(0, targetPax));
        }
      }, 40);
    },
    true
  );

  const mo = new MutationObserver(() => {
    ensurePaxControls();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState !== "loading") ensurePaxControls();
  else document.addEventListener("DOMContentLoaded", ensurePaxControls);
})();
`;

app = app + "\n" + v20.trim() + "\n";
fs.writeFileSync("app.js", app, "utf8");

if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'diamora-v" + Date.now() + "'");
  fs.writeFileSync("sw.js", sw, "utf8");
}

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "offline-sync.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}
console.log("OK_SEAT_OK_AUTOCLOSE_V20");
