const fs = require("fs");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_PAX_SEAT_FLOW_FIX \*\/[\s\S]*$/m, "").trim();

const fix = `
/* DIAMORA_PAX_SEAT_FLOW_FIX */
(function () {
  let pax = 1;
  let picked = [];

  function findPaxField() {
    return (
      document.querySelector('#dm-pax-count, #paxCount, input[name="pax"], input[name="passengerCount"], input[name="passengers"]') ||
      null
    );
  }

  function getPax() {
    const inp = findPaxField();
    if (inp) {
      const v = parseInt(inp.value, 10);
      if (Number.isFinite(v) && v >= 1) pax = v;
    }
    return pax;
  }

  function setPax(nextVal) {
    pax = Math.max(1, parseInt(nextVal, 10) || 1);
    const inp = findPaxField();
    if (inp) {
      inp.value = String(pax);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    }
    document.querySelectorAll("#dm-pax-value, .dm-pax-value, [data-pax-display]").forEach((el) => {
      el.textContent = String(pax);
    });
  }

  function findSeatBox() {
    return (
      document.querySelector("#seatModal, #seat-modal, .seat-modal, #seatPicker, .seat-picker, [data-seat-modal], [data-seat-picker]") ||
      document.querySelector("#seatGrid, .seat-grid, #seats, .seats")?.closest("dialog, .modal, .drawer, .popup, .card, section, div") ||
      null
    );
  }

  function openSeats() {
    picked = [];
    const n = getPax();
    const box = findSeatBox();
    if (box) {
      if (typeof box.showModal === "function" && !box.open) {
        try { box.showModal(); } catch (_) {}
      }
      box.hidden = false;
      box.style.display = "block";
      box.classList.remove("hidden", "hide", "closed");
      box.classList.add("open", "show", "active");
      box.dataset.targetPax = String(n);
    }
    document.dispatchEvent(new CustomEvent("diamora:open-seat-picker", { detail: { pax: n } }));
  }

  function closeSeats() {
    const box = findSeatBox();
    if (!box) return;
    if (typeof box.close === "function" && box.open) {
      try { box.close(); } catch (_) {}
    }
    box.removeAttribute("open");
    box.classList.remove("open", "show", "active");
    box.classList.add("hidden");
    box.style.display = "none";
  }

  function validateSelection(seats) {
    const n = getPax();
    const seatVal = seats.join(", ");
    document.querySelectorAll('#dm-f-seat, input[name="seat"], input[name="seats"], [name="selectedSeats"]').forEach((inp) => {
      inp.value = seatVal;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
    if (typeof window.validateSeats === "function") window.validateSeats(seats, n);
    document.dispatchEvent(new CustomEvent("diamora:seat-validation", { detail: { seats, pax: n, ok: seats.length === n } }));
  }

  function mountControls() {
    const inp = findPaxField();
    const host = document.getElementById("dm-pax-bar") || (inp ? inp.parentElement : null);
    if (!host || host.querySelector(".dm-pax-controls-ready")) return;

    const bar = document.createElement("span");
    bar.className = "dm-pax-controls-ready";
    bar.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-left:6px;";

    const btnMinus = document.createElement("button");
    btnMinus.type = "button";
    btnMinus.textContent = "-";
    btnMinus.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); setPax(getPax() - 1); };

    const btnPlus = document.createElement("button");
    btnPlus.type = "button";
    btnPlus.textContent = "+";
    btnPlus.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); setPax(getPax() + 1); };

    const btnOk = document.createElement("button");
    btnOk.type = "button";
    btnOk.textContent = "OK";
    btnOk.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); openSeats(); };

    bar.append(btnMinus, btnPlus, btnOk);
    host.appendChild(bar);
  }

  document.addEventListener("click", (ev) => {
    const seat = ev.target.closest(".seat, [data-seat], [data-seat-no], .seza");
    if (!seat) return;
    if (seat.classList.contains("occupied") || seat.classList.contains("taken") || seat.dataset.occupied === "true") return;

    const targetPax = getPax();
    const code = seat.dataset.seat || seat.dataset.seatNo || (seat.textContent || "").trim();
    if (!code) return;

    setTimeout(() => {
      const selected = Array.from(document.querySelectorAll(".seat.selected, .seat.active, [data-seat][data-selected='true']"))
        .map((el) => el.dataset.seat || el.dataset.seatNo || (el.textContent || "").trim())
        .filter(Boolean);

      picked = selected.length ? selected.slice(0, targetPax) : Array.from(new Set([...picked, code])).slice(0, targetPax);

      if (picked.length >= targetPax) {
        closeSeats();
        validateSelection(picked);
      }
    }, 30);
  }, true);

  const obs = new MutationObserver(() => mountControls());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") mountControls();
  else document.addEventListener("DOMContentLoaded", mountControls);
})();
`;

fs.writeFileSync("app.js", app + "\n" + fix.trim() + "\n", "utf8");
console.log("PAX_SEAT_FLOW_UPDATED_NO_BUILD");
