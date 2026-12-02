const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\/\* DIAMORA_ADD_OK_BTN_ONLY \*\/[\s\S]*$/m, "").trim();

const addOk = `
/* DIAMORA_ADD_OK_BTN_ONLY */
(function () {
  function injectOkButton() {
    const dlg = document.getElementById("modal") || document.querySelector("dialog, .modal");
    if (!dlg) return;
    if (dlg.querySelector("#dm-ok-btn")) return;

    const buttons = Array.from(dlg.querySelectorAll("button"));
    const plusBtn = buttons.find((b) => (b.textContent || "").trim() === "+");
    const minusBtn = buttons.find((b) => (b.textContent || "").trim() === "-");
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
      try {
        if (typeof dlg.close === "function" && dlg.open) dlg.close();
      } catch (_) {}
      dlg.removeAttribute("open");
      dlg.classList.remove("open", "active", "show");
    });

    anchor.insertAdjacentElement("afterend", okBtn);
  }

  const obs = new MutationObserver(injectOkButton);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") injectOkButton();
  else document.addEventListener("DOMContentLoaded", injectOkButton);
})();
`;

app = app + "\n" + addOk;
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
console.log("Voapetraka ny bokotra OK eo anilan'ny - sy +.");
