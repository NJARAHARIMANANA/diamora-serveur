const fs = require("fs");
const path = require("path");

let code = fs.readFileSync("app.js", "utf8");
code = code.replace(/\r?\n?\/\* DIAMORA_VISUAL_ICONS_ONLY_V1 \*\/[\s\S]*$/m, "").trim();

const iconsAddon = `
/* DIAMORA_VISUAL_ICONS_ONLY_V1 */
(function () {
  if (!document.getElementById("dm-icons-style")) {
    const st = document.createElement("style");
    st.id = "dm-icons-style";
    st.textContent =
      ".dm-ico{display:inline-flex;align-items:center;justify-content:center;margin-right:6px;font-size:1.05em;line-height:1;vertical-align:middle;}" +
      "button, a.btn, [role='button']{display:inline-flex;align-items:center;justify-content:center;gap:4px;}";
    document.head.appendChild(st);
  }

  const EXACT_MAP = [
    { match: /^ok$/i, ico: "\u2705" },
    { match: /^modifier$/i, ico: "\u270F\uFE0F" },
    { match: /^hanova$/i, ico: "\u270F\uFE0F" },
    { match: /^appel$/i, ico: "\uD83D\uDCDE" },
    { match: /^hiantso$/i, ico: "\uD83D\uDCDE" },
    { match: /^sms$/i, ico: "\uD83D\uDCAC" },
    { match: /^message$/i, ico: "\uD83D\uDCAC" },
    { match: /^handefa sms$/i, ico: "\uD83D\uDCAC" },
    { match: /^message automatique$/i, ico: "\u26A1" },
    { match: /^confirmer$/i, ico: "\u2714\uFE0F" },
    { match: /^hamafiso$/i, ico: "\u2714\uFE0F" },
    { match: /^valider$/i, ico: "\u2705" },
    { match: /^tehirizo$/i, ico: "\uD83D\uDCBE" },
    { match: /^akatona$/i, ico: "\u2716\uFE0F" },
    { match: /^fermer$/i, ico: "\u2716\uFE0F" },
    { match: /^hanafoana$/i, ico: "\uD83D\uDDD1\uFE0F" },
    { match: /^annuler$/i, ico: "\uD83D\uDDD1\uFE0F" },
    { match: /^retour$/i, ico: "\u2B05\uFE0F" }
  ];

  const LABEL_MAP = [
    { key: "isan'ny mpandeha", ico: "\uD83D\uDC65" },
    { key: "isan’ny mpandeha", ico: "\uD83D\uDC65" },
    { key: "anarana", ico: "\uD83D\uDC64" },
    { key: "fanampin", ico: "\uD83D\uDC64" },
    { key: "laharana finday", ico: "\uD83D\uDCF1" },
    { key: "finday", ico: "\uD83D\uDCF1" },
    { key: "vola voaloa", ico: "\uD83D\uDCB5" },
    { key: "tavela", ico: "\u23F3" },
    { key: "sarandalana", ico: "\uD83C\uDFAB" },
    { key: "fandoavam-bola", ico: "\uD83D\uDCB3" },
    { key: "karazana dia", ico: "\uD83D\uDE90" },
    { key: "toerana hialana", ico: "\uD83D\uDCCD" },
    { key: "cin", ico: "\uD83E\uDEAA" },
    { key: "adiresy", ico: "\uD83C\uDFE0" },
    { key: "seza", ico: "\uD83D\uDCBA" }
  ];

  function decorateUI() {
    document.querySelectorAll("button, a.btn, #dm-sum-appel, #dm-sum-sms, #dm-seat-panel a").forEach((el) => {
      if (el.dataset && el.dataset.dmIcoDone === "1") return;
      if (el.hasAttribute("data-seat")) return;
      const raw = (el.textContent || "").trim();
      if (!raw || raw.length > 28) return;
      const found = EXACT_MAP.find((m) => m.match.test(raw));
      if (found) {
        const sp = document.createElement("span");
        sp.className = "dm-ico";
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = found.ico;
        el.insertBefore(sp, el.firstChild);
        el.dataset.dmIcoDone = "1";
      }
    });

    document.querySelectorAll("#modal label, #dm-pax-bar > span:first-child, #dm-booked-summary-card div").forEach((el) => {
      if (el.dataset && el.dataset.dmLblIco === "1") return;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (!txt || txt.length > 45) return;
      const hit = LABEL_MAP.find((item) => txt.startsWith(item.key));
      if (hit) {
        const sp = document.createElement("span");
        sp.className = "dm-ico";
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = hit.ico;
        el.insertBefore(sp, el.firstChild);
        el.dataset.dmLblIco = "1";
      }
    });
  }

  const obs = new MutationObserver(decorateUI);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") decorateUI();
  else document.addEventListener("DOMContentLoaded", decorateUI);
})();
`;

const updated = code + "\n" + iconsAddon.trim() + "\n";
fs.writeFileSync("app.js", updated, "utf8");
for (const sub of ["public", "www", "dist"]) {
  const target = path.join(sub, "app.js");
  if (fs.existsSync(target)) fs.writeFileSync(target, updated, "utf8");
}

const ver = Date.now();
for (const htmlPath of ["index.html", path.join("public", "index.html"), path.join("www", "index.html")]) {
  if (fs.existsSync(htmlPath)) {
    let html = fs.readFileSync(htmlPath, "utf8");
    html = html.replace(/app\.js(\?[^"']*)?/g, "app.js?v=" + ver);
    fs.writeFileSync(htmlPath, html, "utf8");
  }
}
console.log("OK_VISUAL_ICONS_ONLY");
