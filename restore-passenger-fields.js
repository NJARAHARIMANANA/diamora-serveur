const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_UI_SCOPE_RULES_V18 \*\/[\s\S]*$/m, "").trim();
app = app.replace(/\r?\n?\/\* DIAMORA_PAX_ONLY_BOOKING_V17 \*\/[\s\S]*$/m, "").trim();
app = app.replace(/\r?\n?\/\* DIAMORA_PASSENGER_FIELDS_RESTORE_V19 \*\/[\s\S]*$/m, "").trim();

const v19 = `
/* DIAMORA_PASSENGER_FIELDS_RESTORE_V19 */
(function () {
  function isModalOpen() {
    const dlg = document.getElementById("modal");
    return !!(dlg && dlg.open);
  }

  function isParcelOrAccountForm(form) {
    if (!form) return false;
    const text = (form.innerText || form.textContent || "").toLowerCase();
    const hasParcel = !!(form.querySelector('input[name="item"], #dm-p-item') || /colis|entana|mpandefa|mpandray/.test(text));
    const hasAccountDoc = !!(form.querySelector('input[type="file"], input[name*="cin" i]') || /karapanondro|recto|verso|antontaratasy/.test(text));
    return hasParcel || hasAccountDoc;
  }

  function restorePassengerFields() {
    const dlg = document.getElementById("modal");
    const open = isModalOpen();
    const form = open && dlg ? dlg.querySelector("form") : null;
    const isBooking = open && !isParcelOrAccountForm(form);

    // 1. Isan'ny mpandeha (#dm-pax-bar)
    document.querySelectorAll("#dm-pax-bar").forEach((bar) => {
      bar.style.display = isBooking ? "flex" : "none";
    });

    // 2. Tapadalana, stopType, stopPlace, customFare, ary PA / voaloa
    const selectors = [
      '[name="tapadalana"]',
      '[name="stopType"]',
      '#dm-r-stoptype',
      '[name="stopPlace"]',
      '[name="customFare"]',
      '[name="payMode"]',
      '[name="paymentMode"]',
      '[name="payment"]'
    ];

    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (!open) return;
        const inModal = !!(dlg && dlg.contains(el));
        if (!inModal) return;
        if (isBooking) {
          el.style.display = "";
          if (el.parentElement) el.parentElement.style.display = "";
          const grp = el.closest(".field, .form-group, .row, .col, label");
          if (grp) grp.style.display = "";
        }
      });
    });

    // Ataovy azo antoka fa misy option "PA" raha select na radio/checkbox ny fandoavambola
    if (isBooking && form) {
      form.querySelectorAll('select[name*="pay" i], select[name*="mode" i]').forEach((sel) => {
        const hasPA = Array.from(sel.options || []).some((o) => /^(pa|payé à l'arrivée|paye a l'arrivee)$/i.test((o.value || o.text || "").trim()));
        if (!hasPA) {
          const opt = document.createElement("option");
          opt.value = "PA";
          opt.textContent = "PA";
          sel.appendChild(opt);
        }
      });
    }
  }

  // Camera scan ho an'ny compte / Admin (recto, verso, antontaratasy)
  function wireCameraScan() {
    const root = document.getElementById("modal") || document.body;
    if (!root) return;
    root.querySelectorAll('input[type="file"]').forEach((inp) => {
      if (inp.dataset.dmScanWiredV19 === "1") return;
      const box = inp.closest(".field, .form-group, .row, .col, label, div") || inp.parentElement;
      const labelTxt = ((box && (box.innerText || box.textContent)) || inp.name || inp.id || "").toLowerCase();
      if (!/cin|karapanondro|recto|verso|antontaratasy|admin|permis|carte|pièce|piece|doc|scan|photo|sary/.test(labelTxt)) return;

      inp.dataset.dmScanWiredV19 = "1";
      inp.setAttribute("accept", "image/*");
      inp.setAttribute("capture", "environment");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Camera Scan";
      btn.style.cssText = "margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #0f766e;background:#f0fdfa;color:#0f766e;font-weight:600;cursor:pointer;";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        inp.setAttribute("capture", "environment");
        inp.click();
      });
      inp.insertAdjacentElement("afterend", btn);
    });
  }

  // Rehefa manindry seza efa misy olona: tsy aseho ny mombamomba azy, Appel, sy Message
  function cleanOccupiedSeatView() {
    document.querySelectorAll("button, a, [role='button']").forEach((el) => {
      const t = (el.textContent || "").trim().toLowerCase();
      if (/^(appel|antsoina|miantso|message|hafatra|sms)$/.test(t)) {
        const card = el.closest("[data-occupied='true'], .occupied-seat-info, .passenger-card, .seat-detail-card");
        if (card) el.style.display = "none";
      }
    });
  }

  const observer = new MutationObserver(() => {
    restorePassengerFields();
    wireCameraScan();
    cleanOccupiedSeatView();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "class", "style"]
  });

  const run = () => {
    restorePassengerFields();
    wireCameraScan();
    cleanOccupiedSeatView();
  };
  if (document.readyState !== "loading") run();
  else document.addEventListener("DOMContentLoaded", run);
})();
`;

app = app + "\n" + v19.trim() + "\n";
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
console.log("OK_V19_RESTORED");
