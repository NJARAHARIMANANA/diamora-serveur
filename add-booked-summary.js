const fs = require("fs");
let code = fs.readFileSync("app.js", "utf8");

code = code.replace(/\r?\n?\/\* DIAMORA_BOOKED_SEAT_SUMMARY_V1 \*\/[\s\S]*$/m, "").trim();

const bookedSummaryBlock = `
/* DIAMORA_BOOKED_SEAT_SUMMARY_V1 */
(function () {
  function getDbRef() {
    return (typeof db !== "undefined" && db) ? db : (window.db || { trips: [] });
  }

  function formatAr(val) {
    const num = Math.max(0, Number(val) || 0);
    if (typeof cash === "function") return cash(num);
    return num.toLocaleString("fr-FR") + " Ar";
  }

  function findBookingForSeat(seatNum) {
    const d = getDbRef();
    const trips = Array.isArray(d.trips) ? d.trips : [];
    const targetTripId = window.__dmTripId || (typeof curTripId !== "undefined" ? curTripId : null);

    const orderedTrips = targetTripId
      ? trips.slice().sort((a, b) => (String(a.id) === String(targetTripId) ? -1 : String(b.id) === String(targetTripId) ? 1 : 0))
      : trips;

    for (const t of orderedTrips) {
      const list = Array.isArray(t.bookings) ? t.bookings : [];
      const b = list.find(
        (item) =>
          item &&
          item.status !== "cancelled" &&
          Array.isArray(item.seat) &&
          item.seat.map(Number).includes(Number(seatNum))
      );
      if (b) return { trip: t, booking: b };
    }
    return null;
  }

  function computeAmounts(trip, booking) {
    const seatCount = Array.isArray(booking.seat) && booking.seat.length ? booking.seat.length : Math.max(1, Number(booking.count) || 1);
    const unitFare = booking.customFare != null && Number(booking.customFare) >= 0
      ? Number(booking.customFare)
      : Number(trip && trip.fare ? trip.fare : 0);
    const totalDue = unitFare * seatCount;
    const paid = booking.payMode === "PA" ? 0 : Math.max(0, Number(booking.paid) || 0);
    const remaining = Math.max(0, totalDue - paid);
    return { paid, remaining, totalDue };
  }

  function renderBookedDetailsPanel(seatNum) {
    const dlg = document.getElementById("modal");
    if (!dlg || !dlg.open) return;

    const found = findBookingForSeat(seatNum);
    if (!found) return;

    const { trip, booking } = found;
    const { paid, remaining } = computeAmounts(trip, booking);
    const cleanPhone = String(booking.phone || "").replace(/[^+\\d]/g, "");
    const autoText = typeof window.diaMoraAutoMsg === "function"
      ? window.diaMoraAutoMsg(trip, booking.name)
      : ("Miarahaba anao " + (booking.name || "mpandeha") + ", seza #" + seatNum + ".");

    const existing = document.getElementById("dm-booked-summary-card");
    if (existing) existing.remove();

    const card = document.createElement("div");
    card.id = "dm-booked-summary-card";
    card.style.cssText =
      "margin-top:12px;padding:12px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;";

    card.innerHTML =
      '<div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:6px;">' +
        "Seza #" + seatNum + " \u2014 " + (booking.name || "Mpandeha") +
        (booking.phone ? " (" + booking.phone + ")" : "") +
      "</div>" +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:13px;margin-bottom:10px;">' +
        '<div>Vola voaloa: <b style="color:#15803d;">' + formatAr(paid) + "</b></div>" +
        '<div>Tavela: <b style="color:' + (remaining > 0 ? "#b91c1c" : "#15803d") + ';">' + formatAr(remaining) + "</b></div>" +
      "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
        '<button type="button" id="dm-sum-modifier" style="padding:7px 12px;border-radius:8px;border:0;background:#d97706;color:#fff;font-weight:700;cursor:pointer;">Modifier</button>' +
        '<a id="dm-sum-appel" href="tel:' + cleanPhone + '" style="padding:7px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;">Appel</a>' +
        '<a id="dm-sum-sms" href="sms:' + cleanPhone + "?body=" + encodeURIComponent(autoText) + '" style="padding:7px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;">SMS</a>' +
      "</div>";

    const host = dlg.querySelector(".modalbody") || dlg;
    host.appendChild(card);

    const modBtn = card.querySelector("#dm-sum-modifier");
    if (modBtn) {
      modBtn.onclick = () => {
        if (typeof editBooking === "function") {
          editBooking(trip, booking);
        } else if (typeof window.diaMoraOpenSeatActions === "function") {
          window.diaMoraOpenSeatActions(trip.id, seatNum);
          const eb = document.getElementById("dm-edit-box");
          if (eb) eb.style.display = "block";
        }
      };
    }
  }

  document.addEventListener("click", (ev) => {
    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-seat]") : null;
    if (!seatEl) return;
    const seatNum = Number(seatEl.getAttribute("data-seat"));
    if (!Number.isFinite(seatNum) || seatNum <= 0) return;

    setTimeout(() => {
      renderBookedDetailsPanel(seatNum);
    }, 45);
  }, true);
})();
`;

fs.writeFileSync("app.js", code + "\n" + bookedSummaryBlock.trim() + "\n", "utf8");
console.log("OK_BOOKED_SEAT_SUMMARY_V1");
