const fs = require("fs");
const path = require("path");

let code = fs.readFileSync("app.js", "utf8");
code = code.replace(/\r?\n?\/\* DIAMORA_TOMPONA_FIARA_OWNER_MODULE_V1 \*\/[\s\S]*$/m, "").trim();

const ownerModule = `
/* DIAMORA_TOMPONA_FIARA_OWNER_MODULE_V1 */
(function () {
  function getDb() {
    if (typeof db !== "undefined" && db) return db;
    if (window.db) return window.db;
    return { users: [], accounts: [], trips: [], parcels: [], expenses: [] };
  }

  function saveDb() {
    try {
      if (typeof save === "function") save(getDb());
      else if (typeof window.save === "function") window.save(getDb());
    } catch (_) {}
  }

  function fmtMoney(v) {
    const n = Number(v) || 0;
    if (typeof cash === "function") return cash(n);
    return n.toLocaleString("fr-FR") + " Ar";
  }

  function normPlate(p) {
    return String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function getAccountsList(d) {
    if (Array.isArray(d.accounts)) return d.accounts;
    if (Array.isArray(d.users)) return d.users;
    d.accounts = [];
    return d.accounts;
  }

  function getCurrentUser(d) {
    if (typeof curUser !== "undefined" && curUser) return curUser;
    if (d && d.user) return d.user;
    if (window.curUser) return window.curUser;
    return null;
  }

  function isAdminUser(u) {
    if (!u) return false;
    const r = String(u.role || "").toLowerCase();
    return r === "admin" || r === "administrateur" || u.isAdmin === true;
  }

  function isOwnerRoleVal(r) {
    const v = String(r || "").toLowerCase();
    return v === "owner" || v === "tompona fiara" || v === "tompona_fiara";
  }

  // 1. Fanokafana kaonty: ampidirina "Tompona fiara", miova "Permis de conduire" -> "Carte grise", ary mila confirmation Admin
  function enhanceAccountCreationForm() {
    const dlg = document.getElementById("modal");
    const roots = [document];
    if (dlg && dlg.open) roots.push(dlg);

    roots.forEach((root) => {
      root.querySelectorAll("form, div, section").forEach((box) => {
        const roleSel = box.querySelector('select[name="role"], select#role, select[id*="role"]');
        if (!roleSel) return;

        if (!Array.from(roleSel.options).some((o) => isOwnerRoleVal(o.value) || isOwnerRoleVal(o.textContent))) {
          const opt = document.createElement("option");
          opt.value = "owner";
          opt.textContent = "Tompona fiara";
          roleSel.appendChild(opt);
        }

        const isOwner = isOwnerRoleVal(roleSel.value);

        // Mitady saha "Permis de conduire" eo akaiky na ao anatin'ny form
        const allInputs = Array.from(box.querySelectorAll("input, label, div, span"));
        allInputs.forEach((el) => {
          const txt = (el.textContent || "").trim().toLowerCase();
          if (txt.includes("permis de conduire") || txt.includes("permis")) {
            if (el.tagName === "LABEL" || el.tagName === "SPAN") {
              if (!el.dataset.dmOrigLabel) el.dataset.dmOrigLabel = el.textContent;
              el.textContent = isOwner ? "Carte grise" : el.dataset.dmOrigLabel;
            }
          }
          if (el.tagName === "INPUT") {
            const ph = (el.getAttribute("placeholder") || "").toLowerCase();
            const nm = (el.getAttribute("name") || "").toLowerCase();
            if (ph.includes("permis") || nm.includes("permis") || nm.includes("carte")) {
              if (!el.dataset.dmOrigPh) el.dataset.dmOrigPh = el.getAttribute("placeholder") || "";
              el.setAttribute("name", isOwner ? "carteGrise" : (el.dataset.dmOrigName || el.getAttribute("name") || "license"));
              el.setAttribute("placeholder", isOwner ? "Laharana Carte grise" : el.dataset.dmOrigPh);
            }
          }
        });

        // Raha Tompona fiara, ataovy azo antoka fa misy saha laharan'ny fiara (plate)
        if (isOwner && !box.querySelector('input[name="plate"], input[name="plates"], input[id*="plate"]')) {
          const plateField = document.createElement("div");
          plateField.className = "field dm-owner-plate-field";
          plateField.style.marginTop = "8px";
          plateField.innerHTML =
            '<label>Laharan\x27ny fiara (synchronisation automatique)</label>' +
            '<input type="text" name="plate" id="dm-owner-plate-input" placeholder="Ohatra: 1234 TBA">';
          roleSel.parentElement && roleSel.parentElement.insertAdjacentElement("afterend", plateField);
        } else if (!isOwner) {
          const pf = box.querySelector(".dm-owner-plate-field");
          if (pf) pf.remove();
        }
      });
    });
  }

  // Rehefa misy kaonty Tompona fiara vaovao voaforona, apetraka ho pending (miandry confirmation Admin)
  document.addEventListener("submit", (ev) => {
    const form = ev.target;
    if (!form || form.tagName !== "FORM") return;
    const roleSel = form.querySelector('select[name="role"], select#role, select[id*="role"]');
    if (!roleSel || !isOwnerRoleVal(roleSel.value)) return;

    const fd = new FormData(form);
    const carteGrise = String(fd.get("carteGrise") || fd.get("license") || "").trim();
    const plate = String(fd.get("plate") || "").trim();

    setTimeout(() => {
      const d = getDb();
      const list = getAccountsList(d);
      const lastAcc = list[list.length - 1];
      if (lastAcc && isOwnerRoleVal(lastAcc.role || roleSel.value)) {
        lastAcc.role = "owner";
        lastAcc.carteGrise = carteGrise || lastAcc.carteGrise || "";
        if (plate) lastAcc.plate = plate;
        lastAcc.status = "pending";
        lastAcc.approvedByAdmin = false;
        saveDb();
      }
    }, 40);
  }, true);

  // 2. Admin confirmation panel ho an'ny kaonty Tompona fiara miandry fankatoavana
  function renderAdminOwnerConfirmations() {
    const d = getDb();
    const u = getCurrentUser(d);
    if (!isAdminUser(u)) return;

    const list = getAccountsList(d);
    const pendingOwners = list.filter(
      (a) => isOwnerRoleVal(a && a.role) && String(a.status || "pending").toLowerCase() !== "confirmed" && String(a.status || "").toLowerCase() !== "approved"
    );

    let panel = document.getElementById("dm-admin-owner-panel");
    if (!pendingOwners.length) {
      if (panel) panel.remove();
      return;
    }

    if (!panel) {
      panel = document.createElement("div");
      panel.id = "dm-admin-owner-panel";
      panel.style.cssText =
        "margin:14px 0;padding:12px 14px;border:1px solid #f59e0b;border-radius:12px;background:#fffbeb;";
      const mainHost = document.querySelector("main, .main, .content, #app") || document.body;
      mainHost.insertBefore(panel, mainHost.firstChild);
    }

    panel.innerHTML =
      '<div style="font-weight:800;color:#92400e;margin-bottom:8px;">\uD83D\uDEE1\uFE0F Kaonty Tompona fiara miandry confirmation Admin (' + pendingOwners.length + ")</div>" +
      pendingOwners
        .map((acc, idx) => {
          const name = acc.name || acc.phone || "Tompona fiara #" + (idx + 1);
          const cg = acc.carteGrise || acc.license || "-";
          const pl = acc.plate || "-";
          return (
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #fde68a;margin-bottom:6px;flex-wrap:wrap;">' +
              '<div style="font-size:13px;"><b>' + name + "</b> \xB7 Carte grise: <b>" + cg + "</b> \xB7 Fiara: <b>" + pl + "</b></div>" +
              '<button type="button" data-dm-approve-owner="' + idx + '" style="padding:6px 12px;border-radius:8px;border:0;background:#15803d;color:#fff;font-weight:700;cursor:pointer;">\u2714\uFE0F Confirmer</button>' +
            "</div>"
          );
        })
        .join("");

    panel.querySelectorAll("[data-dm-approve-owner]").forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.getAttribute("data-dm-approve-owner"));
        const target = pendingOwners[i];
        if (!target) return;
        target.status = "confirmed";
        target.approvedByAdmin = true;
        target.approvedAt = new Date().toISOString();
        saveDb();
        renderAdminOwnerConfirmations();
        if (typeof toast === "function") toast("Voamarina (confirmed) ny kaontin\x27ny Tompona fiara.");
      };
    });
  }

  // 3. Synchronisation automatique amin'ny alalan'ny laharan'ny fiara + interface Tompona fiara
  function computeOwnerFinance(ownerAcc, d) {
    const ownerPlates = new Set(
      [
        ownerAcc.plate,
        ownerAcc.vehiclePlate,
        ownerAcc.immatriculation,
        ...(Array.isArray(ownerAcc.plates) ? ownerAcc.plates : [])
      ]
        .map(normPlate)
        .filter(Boolean)
    );

    const trips = Array.isArray(d.trips) ? d.trips : [];
    const matchedTrips = trips.filter((t) => {
      if (!t) return false;
      const tp = normPlate(t.plate || t.vehiclePlate || t.immatriculation || t.carPlate || "");
      return tp && ownerPlates.has(tp);
    });

    const tripIds = new Set(matchedTrips.map((t) => String(t.id)));
    const parcels = Array.isArray(d.parcels) ? d.parcels : [];
    const matchedParcels = parcels.filter((p) => {
      if (!p) return false;
      const pp = normPlate(p.plate || p.vehiclePlate || p.immatriculation || "");
      if (pp && ownerPlates.has(pp)) return true;
      return p.tripId != null && tripIds.has(String(p.tripId));
    });

    let totalPassengers = 0;
    let tripIncome = 0;
    const perTripRows = matchedTrips.map((t) => {
      const bookings = Array.isArray(t.bookings) ? t.bookings.filter((b) => b && b.status !== "cancelled") : [];
      const paxCount = bookings.reduce((sum, b) => {
        const c = Array.isArray(b.seat) && b.seat.length ? b.seat.length : Number(b.count || 1);
        return sum + (Number.isFinite(c) ? c : 1);
      }, 0);
      const tIncome = bookings.reduce((sum, b) => {
        const val = b.paid != null && Number(b.paid) > 0
          ? Number(b.paid)
          : (b.payMode === "PA" ? 0 : (Number(b.customFare != null ? b.customFare : (t.fare || 0)) * (Array.isArray(b.seat) && b.seat.length ? b.seat.length : Number(b.count || 1))));
        return sum + (Number.isFinite(val) ? val : 0);
      }, 0);

      totalPassengers += paxCount;
      tripIncome += tIncome;

      return {
        id: t.id,
        label: (t.from || "") + (t.to ? " \u2192 " + t.to : "") + (t.date ? " (" + t.date + ")" : ""),
        plate: t.plate || t.vehiclePlate || t.immatriculation || "-",
        paxCount,
        tIncome
      };
    });

    let parcelIncome = 0;
    matchedParcels.forEach((p) => {
      const amt = Number(p.paid != null ? p.paid : (p.price || 0));
      if (Number.isFinite(amt) && amt > 0) parcelIncome += amt;
    });

    // Vola mivoaka (dépenses) avy amin'ny db.expenses na fandaniana voarakitra ao amin'ny dia
    let expenseOut = 0;
    const expArr = Array.isArray(d.expenses) ? d.expenses : [];
    expArr.forEach((ex) => {
      if (!ex) return;
      const ep = normPlate(ex.plate || ex.vehiclePlate || ex.immatriculation || "");
      if ((ep && ownerPlates.has(ep)) || (ex.tripId != null && tripIds.has(String(ex.tripId)))) {
        const amt = Number(ex.amount || ex.cost || 0);
        if (Number.isFinite(amt) && amt > 0) expenseOut += amt;
      }
    });
    matchedTrips.forEach((t) => {
      if (Array.isArray(t.expenses)) {
        t.expenses.forEach((ex) => {
          const amt = Number(ex && (ex.amount || ex.cost) || 0);
          if (Number.isFinite(amt) && amt > 0) expenseOut += amt;
        });
      }
    });

    const totalIn = tripIncome + parcelIncome;
    const netBalance = totalIn - expenseOut;

    return {
      plates: Array.from(ownerPlates),
      totalPassengers,
      tripIncome,
      parcelIncome,
      parcelCount: matchedParcels.length,
      totalIn,
      expenseOut,
      netBalance,
      perTripRows
    };
  }

  function renderOwnerDashboard() {
    const d = getDb();
    const u = getCurrentUser(d);
    let dash = document.getElementById("dm-owner-dashboard");

    if (!u || !isOwnerRoleVal(u.role)) {
      if (dash) dash.remove();
      return;
    }

    const approved = String(u.status || "").toLowerCase() === "confirmed" || String(u.status || "").toLowerCase() === "approved" || u.approvedByAdmin === true;

    if (!dash) {
      dash = document.createElement("section");
      dash.id = "dm-owner-dashboard";
      dash.style.cssText =
        "margin:14px 0;padding:16px;border:1px solid #cbd5e1;border-radius:14px;background:#ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.04);";
      const mainHost = document.querySelector("main, .main, .content, #app") || document.body;
      mainHost.insertBefore(dash, mainHost.firstChild);
    }

    if (!approved) {
      dash.innerHTML =
        '<div style="font-weight:800;font-size:16px;color:#b45309;margin-bottom:6px;">\uD83D\uDE90 Espace Tompona fiara \u2014 Miandry confirmation Admin</div>' +
        '<div style="font-size:13px;color:#475569;">Efa voaray ny fangatahana kaonty (Carte grise: <b>' +
        (u.carteGrise || u.license || "-") +
        "</b>). Rehefa avy manao confirmation ny Admin dia hisokatra ny synchronisation automatique sy ny tatitra ara-bola.</div>";
      return;
    }

    const fin = computeOwnerFinance(u, d);
    const platesText = fin.plates.length ? fin.plates.join(", ") : "Tsy mbola misy laharana fiara voarakitra";

    dash.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<div>' +
          '<div style="font-weight:800;font-size:16px;color:#0f5132;">\uD83D\uDE90 Tompona fiara \u2014 Synchronisation automatique</div>' +
          '<div style="font-size:12px;color:#475569;">Laharan\x27ny fiara mifandray: <b>' + platesText + "</b></div>" +
        "</div>" +
        '<span style="font-size:12px;padding:4px 10px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:700;">\u2714\uFE0F Voamarina Admin</span>' +
      "</div>" +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px;">' +
        '<div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">' +
          '<div style="font-size:12px;color:#64748b;">\uD83D\uDC65 Fitambaran\x27ny mpandeha</div>' +
          '<div style="font-size:18px;font-weight:800;color:#0f172a;">' + fin.totalPassengers + " olona</div>" +
        "</div>" +
        '<div style="padding:10px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;">' +
          '<div style="font-size:12px;color:#166534;">\uD83D\uDCB5 Vola miditra (Dia + Colis)</div>' +
          '<div style="font-size:18px;font-weight:800;color:#15803d;">' + fmtMoney(fin.totalIn) + "</div>" +
          '<div style="font-size:11px;color:#475569;">Dia: ' + fmtMoney(fin.tripIncome) + " \xB7 Colis (" + fin.parcelCount + "): " + fmtMoney(fin.parcelIncome) + "</div>" +
        "</div>" +
        '<div style="padding:10px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;">' +
          '<div style="font-size:12px;color:#991b1b;">\uD83D\uDCB8 Vola mivoaka</div>' +
          '<div style="font-size:18px;font-weight:800;color:#b91c1c;">' + fmtMoney(fin.expenseOut) + "</div>" +
        "</div>" +
        '<div style="padding:10px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;">' +
          '<div style="font-size:12px;color:#1e40af;">\uD83D\uDCCA Ambiny / Tombony</div>' +
          '<div style="font-size:18px;font-weight:800;color:#1d4ed8;">' + fmtMoney(fin.netBalance) + "</div>" +
        "</div>" +
      "</div>" +
      '<div style="font-weight:700;font-size:13px;color:#1e293b;margin-bottom:6px;">Isan\x27ny mpandeha sy vola azo isaky ny dia:</div>' +
      (fin.perTripRows.length
        ? '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:13px;">' +
            '<thead><tr style="text-align:left;border-bottom:1px solid #e2e8f0;color:#475569;">' +
              '<th style="padding:6px 8px;">Dia</th>' +
              '<th style="padding:6px 8px;">Fiara</th>' +
              '<th style="padding:6px 8px;">Mpandeha</th>' +
              '<th style="padding:6px 8px;">Vola azo</th>' +
            "</tr></thead><tbody>" +
            fin.perTripRows
              .map(
                (r) =>
                  '<tr style="border-bottom:1px solid #f1f5f9;">' +
                    '<td style="padding:6px 8px;">' + (r.label || r.id) + "</td>" +
                    '<td style="padding:6px 8px;">' + r.plate + "</td>" +
                    '<td style="padding:6px 8px;"><b>' + r.paxCount + "</b></td>" +
                    '<td style="padding:6px 8px;"><b style="color:#15803d;">' + fmtMoney(r.tIncome) + "</b></td>" +
                  "</tr>"
              )
              .join("") +
          "</tbody></table></div>"
        : '<div style="font-size:12px;color:#64748b;">Tsy mbola misy dia mifanaraka amin\x27ny laharan\x27ny fiara amin\x27izao.</div>');
  }

  function syncAllOwnerViews() {
    enhanceAccountCreationForm();
    renderAdminOwnerConfirmations();
    renderOwnerDashboard();
  }

  const mo = new MutationObserver(syncAllOwnerViews);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setInterval(syncAllOwnerViews, 2000);

  if (document.readyState !== "loading") syncAllOwnerViews();
  else document.addEventListener("DOMContentLoaded", syncAllOwnerViews);
})();
`;

const updated = code + "\n" + ownerModule.trim() + "\n";
fs.writeFileSync("app.js", updated, "utf8");
for (const sub of ["public", "www", "dist"]) {
  const target = path.join(sub, "app.js");
  if (fs.existsSync(target)) fs.writeFileSync(target, updated, "utf8");
}
console.log("OK_TOMPONA_FIARA_MODULE_ADDED");
