const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// 1. Esory tanteraka ny bokotra "+ Hanao reservation" (DM_DIRECT_RESERVATION_TRIGGER)
app = app.replace(/\/\* DM_DIRECT_RESERVATION_TRIGGER \*\/[\s\S]*$/m, "").trim();

// 2. Ahitsy ny bokotra + sy - ao amin'ny openReservationForm mba tsy hifandona amin'ny listener hafa
app = app.replace(
  'pDec.onclick = () => changePax(pax - 1);\n    pInc.onclick = () => changePax(pax + 1);',
  `pDec.onclick = (e) => { e.preventDefault(); e.stopPropagation(); changePax(pax - 1); };
    pInc.onclick = (e) => { e.preventDefault(); e.stopPropagation(); changePax(pax + 1); };`
);

// 3. Alamina ny seza:
// Laharana 1: [Chauffeur (2 cols)] [1] [2]
// Laharana 2: [3] [4] [5] [6]
// Laharana 3: [7] [8] [9] [10] ... mitohy hatrany
const seatLayoutPatch = `
/* DIAMORA_SEAT_GRID_4COL_V7 */
(function () {
  function arrangeSeatGrid() {
    const containers = document.querySelectorAll(".seats, .seat-grid, .bus, .seatmap");
    containers.forEach((grid) => {
      if (grid.dataset.dmArranged === "1") return;
      const seatItems = Array.from(grid.querySelectorAll("[data-seat], [data-occupied], .seat")).filter(
        (el) => !el.classList.contains("driver") && !el.dataset.dmDriver
      );
      if (!seatItems.length) return;

      // Alahatra araka ny laharana 1, 2, 3, 4...
      seatItems.sort((a, b) => {
        const na = Number(a.getAttribute("data-occupied") || a.getAttribute("data-seat") || (a.textContent || "").replace(/[^\\d]/g, "") || 0);
        const nb = Number(b.getAttribute("data-occupied") || b.getAttribute("data-seat") || (b.textContent || "").replace(/[^\\d]/g, "") || 0);
        return na - nb;
      });

      // Esory izay marika chauffeur taloha raha misy dia avereno apetraka madio eo aloha
      Array.from(grid.querySelectorAll(".driver, [data-dm-driver]")).forEach((d) => d.remove());

      grid.style.display = "grid";
      grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
      grid.style.gap = "8px";
      grid.style.alignItems = "stretch";

      const drv = document.createElement("div");
      drv.setAttribute("data-dm-driver", "1");
      drv.className = "driver";
      drv.textContent = "Chauffeur";
      drv.style.cssText =
        "grid-column: span 2; display:flex; align-items:center; justify-content:center; " +
        "padding:10px 8px; border-radius:8px; background:#1e293b; color:#fff; font-weight:700; " +
        "user-select:none; pointer-events:none;";

      grid.innerHTML = "";
      grid.appendChild(drv);
      seatItems.forEach((item) => {
        item.style.gridColumn = "span 1";
        grid.appendChild(item);
      });
      grid.dataset.dmArranged = "1";
    });
  }

  const obs = new MutationObserver(() => arrangeSeatGrid());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") arrangeSeatGrid();
  else document.addEventListener("DOMContentLoaded", arrangeSeatGrid);
})();
`;

app = app.replace(/\/\* DIAMORA_SEAT_GRID_4COL_V7 \*\/[\s\S]*$/m, "").trim();
app = app + "\n" + seatLayoutPatch;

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
console.log("Vita ny fanalaminana ny seza (Chauffeur, 1, 2 / 3,4,5,6 / 7,8,9,10), ny bokotra +, ary nesorina ny +Hanao reservation.");
