const fs = require("fs");
let app = fs.readFileSync("app.js", "utf8");

// 1. Soloy mivantana ny $('[data-occupied]').forEach ho $$('[data-occupied]').forEach
app = app.replace("$('[data-occupied]').forEach(", "$$('[data-occupied]').forEach(");
app = app.replace('$("[data-occupied]").forEach(', '$$("[data-occupied]").forEach(');

// 2. Ataovy azo antoka fa ny delegate dia mamaky koa ny data-occupied="<seza>"
if (!app.includes("/* DATA_OCCUPIED_ATTR_FIX */")) {
  const fix = `
/* DATA_OCCUPIED_ATTR_FIX */
document.addEventListener("click", function (ev) {
  const el = ev.target && ev.target.closest ? ev.target.closest("[data-occupied]") : null;
  if (!el) return;
  const seatNum = Number(el.getAttribute("data-occupied") || el.dataset.occupied);
  if (!seatNum || Number.isNaN(seatNum)) return;
  const tripId = el.dataset.trip || (el.closest("[data-trip]") && el.closest("[data-trip]").dataset.trip) || window.currentTripId;
  if (tripId && typeof window.diaMoraOpenSeatActions === "function") {
    ev.preventDefault();
    ev.stopPropagation();
    window.diaMoraOpenSeatActions(tripId, seatNum);
  }
}, true);
`;
  app = app + "\n" + fix;
}

fs.writeFileSync("app.js", app, "utf8");
console.log("Voahitsy ny $('[data-occupied]').forEach -> $$('[data-occupied]').forEach ao amin'ny app.js.");
