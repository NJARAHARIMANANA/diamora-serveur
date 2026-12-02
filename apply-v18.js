const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\r?\n?\/\* DIAMORA_UI_SCOPE_RULES_V18 \*\/[\s\S]*$/m, "").trim();

const patch = `
/* DIAMORA_UI_SCOPE_RULES_V18 */
(function () {
  function isPassengerBookingContext(form) {
    if (!form) return false;
    const text = (form.innerText || form.textContent || "").toLowerCase();
    const isParcel = !!(
      form.querySelector('input[name="item"], #dm-p-item, select[name="trip"]') ||
      /colis|entana|mpandefa|mpandray/.test(text)
    );
    if (isParcel) return false;

    const isAccountOrAdmin = !!(
      form.querySelector('input[type="password"], input[name*="cin" i], input[name*="id" i], input[type="file"]') ||
      /compte|kaonty|admin|karapanondro|recto|verso|antontaratasy/.test(text)
    );
    if (isAccountOrAdmin) return false;

    const hasBookingMarker = !!(
      form.querySelector('input[name="phone"], #dm-f-phone, input[type="tel"], input[name="seat"], input[name="seats"], #dm-f-seat, [name="stopType"], #dm-r-stoptype') ||
      /réservation|reservation|mpandeha|seza|tapadalana|sarandalana|voaloa|\bpa\b/.test(text)
    );
    return hasBookingMarker;
  }

  function scopeBookingOnlyFields() {
    const dlg = document.getElementById("modal");
    const isOpen = !!(dlg && dlg.open);
    const form = isOpen ? dlg.querySelector("form") : null;
    const allowBookingFields = isOpen && isPassengerBookingContext(form);

    document.querySelectorAll("#dm-pax-bar").forEach((el) => {
      el.style.display = allowBookingFields ? "flex" : "none";
    });

    const fieldSelectors = [
      '[name="tapadalana"]',
      '[name="stopType"]',
      '#dm-r-stoptype',
      '[name="stopPlace"]',
      '[name="customFare"]',
      '[name="payMode"]',
      '[name="paymentMode"]',
      '[name="payment"]'
    ];

    fieldSelectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((ctrl) => {
        const insideModal = !!(dlg && dlg.contains(ctrl));
        if (!insideModal) return;
        const wrapper = ctrl.closest(".field, .form-group, .row, .col, label, div") || ctrl;
        wrapper.style.display = allowBookingFields ? "" : "none";
      });
    });

    if (isOpen && form) {
      Array.from(form.querySelectorAll("label, .field, .form-group, .row, div")).forEach((box) => {
        if (box.querySelector("input, select, textarea, button, table")) return;
        const t = (box.textContent || "").trim().toLowerCase();
        if (/^(karazana dia|fialana|sarandalana|fandoavambola|isan'ny mpandeha)$/.test(t)) {
          box.style.display = allowBookingFields ? "" : "none";
        }
      });
    }
  }

  function openCameraScanModal(targetInput, docTitle) {
    const existing = document.getElementById("dm-cam-scanner-overlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "dm-cam-scanner-overlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(10,15,28,.88);display:flex;align-items:center;justify-content:center;padding:16px;";

    const card = document.createElement("div");
    card.style.cssText = "background:#fff;color:#111;border-radius:14px;max-width:440px;width:100%;padding:16px;box-shadow:0 12px 32px rgba(0,0,0,.35);font-family:inherit;";

    const title = document.createElement("div");
    title.textContent = "Camera Scan — " + (docTitle || "Antontaratasy");
    title.style.cssText = "font-weight:700;font-size:16px;margin-bottom:10px;";

    const video = document.createElement("video");
    video.autoplay = true;
    video.playsInline = true;
    video.style.cssText = "width:100%;max-height:260px;background:#000;border-radius:10px;display:block;object-fit:cover;";

    const status = document.createElement("div");
    status.style.cssText = "font-size:12px;color:#4b5563;margin:8px 0 12px;";
    status.textContent = "Mampifandray amin'ny caméra...";

    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;";

    const snapBtn = document.createElement("button");
    snapBtn.type = "button";
    snapBtn.textContent = "Alaivo sary (Scan)";
    snapBtn.style.cssText = "padding:8px 14px;border-radius:8px;border:0;background:#16a34a;color:#fff;font-weight:600;cursor:pointer;";

    const fileFallbackBtn = document.createElement("button");
    fileFallbackBtn.type = "button";
    fileFallbackBtn.textContent = "Misafidy sary";
    fileFallbackBtn.style.cssText = "padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;cursor:pointer;";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Hakatona";
    closeBtn.style.cssText = "padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;cursor:pointer;";

    let stream = null;
    const cleanup = () => {
      if (stream) {
        stream.getTracks().forEach((tr) => tr.stop());
        stream = null;
      }
      overlay.remove();
    };

    closeBtn.addEventListener("click", cleanup);

    fileFallbackBtn.addEventListener("click", () => {
      cleanup();
      if (targetInput) {
        targetInput.setAttribute("capture", "environment");
        targetInput.click();
      }
    });

    snapBtn.addEventListener("click", () => {
      if (!video.videoWidth || !video.videoHeight) {
        cleanup();
        if (targetInput) {
          targetInput.setAttribute("capture", "environment");
          targetInput.click();
        }
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0);
      canvas.toBlob((blob) => {
        if (blob && targetInput) {
          const safeName = ((docTitle || "scan") + "-" + Date.now() + ".jpg")
            .toLowerCase()
            .replace(/[^a-z0-9._-]+/g, "-");
          const file = new File([blob], safeName, { type: "image/jpeg" });
          try {
            const dt = new DataTransfer();
            dt.items.add(file);
            targetInput.files = dt.files;
            targetInput.dispatchEvent(new Event("change", { bubbles: true }));
          } catch (_) {}
        }
        cleanup();
      }, "image/jpeg", 0.9);
    });

    card.appendChild(title);
    card.appendChild(video);
    card.appendChild(status);
    btnRow.appendChild(fileFallbackBtn);
    btnRow.appendChild(snapBtn);
    btnRow.appendChild(closeBtn);
    card.appendChild(btnRow);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
        .then((s) => {
          stream = s;
          video.srcObject = s;
          status.textContent = "Apetraho tsara eo anoloan'ny caméra ny karapanondro / antontaratasy.";
        })
        .catch(() => {
          status.textContent = "Tsy afaka nanokatra caméra mivantana — tsindrio 'Misafidy sary' raha haka sary.";
        });
    } else {
      status.textContent = "Caméra tsy hita — tsindrio 'Misafidy sary'.";
    }
  }

  function enhanceAccountAdminCameraScan() {
    const root = document.getElementById("modal") || document.body;
    if (!root) return;
    const inputs = root.querySelectorAll('input[type="file"]');
    inputs.forEach((inp) => {
      if (inp.dataset.dmScanWired === "1") return;
      const container = inp.closest(".field, .form-group, .row, .col, label, div") || inp.parentElement;
      const labelText = ((container && (container.innerText || container.textContent)) || inp.name || inp.id || "").toLowerCase();
      const isDocField = /cin|karapanondro|recto|verso|antontaratasy|admin|permis|carte|pièce|piece|doc|scan|photo|sary/.test(labelText);
      if (!isDocField) return;

      inp.dataset.dmScanWired = "1";
      inp.setAttribute("accept", "image/*");
      inp.setAttribute("capture", "environment");

      const scanBtn = document.createElement("button");
      scanBtn.type = "button";
      scanBtn.className = "dm-camera-scan-btn";
      scanBtn.textContent = "Camera Scan";
      scanBtn.style.cssText = "margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #0f766e;background:#f0fdfa;color:#0f766e;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;";
      scanBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const docLabel = inp.getAttribute("data-label") || inp.name || inp.id || "Karapanondro / Antontaratasy";
        openCameraScanModal(inp, docLabel);
      });

      inp.insertAdjacentElement("afterend", scanBtn);
    });
  }

  function hideOccupiedSeatInfoAndContact() {
    document.querySelectorAll("button, a, [role='button']").forEach((el) => {
      const txt = (el.textContent || "").trim().toLowerCase();
      if (/^(appel|antsoina|miantso|message|hafatra|sms)$/.test(txt)) {
        const insideOccupiedCard = el.closest("[data-occupied='true'], .occupied-seat-info, .passenger-card, .seat-detail-card");
        if (insideOccupiedCard) {
          el.style.display = "none";
        }
      }
    });
  }

  document.addEventListener("click", (ev) => {
    const seatEl = ev.target.closest(".seat, [data-seat], [class*='seat']");
    if (!seatEl) return;
    const occupied =
      seatEl.classList.contains("occupied") ||
      seatEl.classList.contains("taken") ||
      seatEl.classList.contains("booked") ||
      seatEl.getAttribute("aria-disabled") === "true" ||
      seatEl.getAttribute("data-occupied") === "true" ||
      seatEl.getAttribute("data-status") === "occupied" ||
      seatEl.getAttribute("data-status") === "taken";

    if (occupied) {
      ev.stopPropagation();
      hideOccupiedSeatInfoAndContact();
    }
  }, true);

  const mo = new MutationObserver(() => {
    scopeBookingOnlyFields();
    enhanceAccountAdminCameraScan();
    hideOccupiedSeatInfoAndContact();
  });
  mo.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "class", "style", "data-occupied", "data-status"]
  });

  const runAll = () => {
    scopeBookingOnlyFields();
    enhanceAccountAdminCameraScan();
    hideOccupiedSeatInfoAndContact();
  };
  if (document.readyState !== "loading") runAll();
  else document.addEventListener("DOMContentLoaded", runAll);
})();
`;

app = app + "\n" + patch.trim() + "\n";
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
console.log("OK_V18_APPLIED");
