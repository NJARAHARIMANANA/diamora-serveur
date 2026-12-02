const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// Ampio bokotra mivantana "+ Reservation" rehefa misokatra ny trip mba hahafahana manao reservation na aiza na aiza
if (!app.includes("/* DM_DIRECT_RESERVATION_TRIGGER */")) {
  const hook = `
/* DM_DIRECT_RESERVATION_TRIGGER */
(function () {
  function ensureTripReservationBtn() {
    const modalBody = document.querySelector("#modal .modalbody, dialog#modal");
    if (!modalBody) return;
    if (document.getElementById("dm-direct-res-btn")) return;
    const seatGrid = modalBody.querySelector("[data-seat], .seats, .seat-grid, .bus");
    if (!seatGrid) return;

    const bar = document.createElement("div");
    bar.id = "dm-direct-res-btn";
    bar.style.cssText = "display:flex;gap:8px;align-items:center;margin:8px 0;padding:8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;";
    bar.innerHTML =
      '<button type="button" id="dm-btn-open-res" style="padding:8px 14px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:700;cursor:pointer;">+ Hanao reservation</button>' +
      '<span id="dm-res-hint" style="font-size:12px;color:#334155;">Tsindrio seza na tsindrio "+ Hanao reservation"</span>';

    seatGrid.parentNode.insertBefore(bar, seatGrid);

    document.getElementById("dm-btn-open-res").onclick = function () {
      const firstFree = modalBody.querySelector("[data-seat]:not([data-occupied])");
      const seatNum = firstFree ? Number(firstFree.getAttribute("data-seat") || 1) : 1;
      if (typeof window.openReservationForm === "function") {
        window.openReservationForm(window.__dmTrip, [seatNum || 1]);
      }
    };
  }

  const obs = new MutationObserver(() => ensureTripReservationBtn());
  obs.observe(document.documentElement, { childList: true, subtree: true });
})();
`;
  app = app + "\n" + hook;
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
console.log("Voapetraka ny bokotra + Hanao reservation sy voavao ny www/.");
