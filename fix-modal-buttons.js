const fs = require("fs");
let s = fs.readFileSync("app.js", "utf8");

if (!s.includes("/* MODAL_BUTTON_SAFEGUARD */")) {
  const safeguard = `
/* MODAL_BUTTON_SAFEGUARD */
(function () {
  function closeModalEl(el) {
    if (!el) return;
    try {
      if (typeof el.close === "function" && el.open) el.close();
    } catch (_) {}
    el.removeAttribute("open");
    el.classList.remove("open", "active", "show");
    if (el.style && el.style.display === "block") el.style.display = "";
  }

  document.addEventListener("click", (ev) => {
    const closeBtn = ev.target && ev.target.closest ? ev.target.closest("[data-close], .btn-close, .close-modal") : null;
    if (closeBtn) {
      const dlg = closeBtn.closest("dialog") || document.getElementById("modal");
      if (dlg) {
        ev.preventDefault();
        closeModalEl(dlg);
      }
      return;
    }

    const txt = (ev.target && ev.target.textContent ? ev.target.textContent : "").trim().toLowerCase();
    if (ev.target && ev.target.matches && ev.target.matches("button, [role='button']")) {
      if (txt === "fermer" || txt === "akatona" || txt === "retour" || txt === "annuler") {
        const dlg = ev.target.closest("dialog") || document.getElementById("modal");
        if (dlg && (dlg.open || dlg.hasAttribute("open") || dlg.classList.contains("open"))) {
          ev.preventDefault();
          closeModalEl(dlg);
        }
      }
    }
  }, true);
})();
`;
  s = s + "\n" + safeguard;
  fs.writeFileSync("app.js", s, "utf8");
  console.log("Voapetraka ao amin'ny app.js ny MODAL_BUTTON_SAFEGUARD.");
}
