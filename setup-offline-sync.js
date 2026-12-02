const fs = require("fs");
const path = require("path");

const syncCode = `
/* DIAMORA_OFFLINE_FIRST_SYNC_V1 */
(function () {
  const QUEUE_KEY = "diamora_offline_queue_v1";
  const SNAPSHOT_KEY = "diamora_offline_snapshot_v1";
  const SYNCING_LOCK = { active: false };

  function uid(prefix) {
    return (prefix || "SYNC") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function loadQueue() {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveQueue(q) {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(Array.isArray(q) ? q : []));
    } catch (_) {}
  }

  function getDbRef() {
    try { if (typeof db !== "undefined" && db) return db; } catch (_) {}
    return window.db || null;
  }

  function saveDbLocal(d) {
    if (!d) return;
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
    try { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ savedAt: Date.now(), db: d })); } catch (_) {}
  }

  function notifyUser(msg) {
    try { if (typeof toast === "function") { toast(msg); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(msg); return; } } catch (_) {}
  }

  function enqueueAction(item) {
    const q = loadQueue();
    const entry = {
      clientId: item.clientId || uid("OP"),
      kind: item.kind, // "booking" | "booking_update" | "parcel" | "parcel_update" | "trip" | "versement"
      method: item.method || "POST",
      url: item.url,
      payload: item.payload || {},
      meta: item.meta || {},
      synced: false,
      attempts: 0,
      createdAt: new Date().toISOString()
    };
    q.push(entry);
    saveQueue(q);
    renderSyncBadge();
    return entry;
  }

  function applyBookingToLocalTrip(tripId, bookingData, clientId) {
    const d = getDbRef();
    if (!d || !Array.isArray(d.trips)) return;
    const trip = d.trips.find((t) => String(t.id) === String(tripId));
    if (!trip) return;
    if (!Array.isArray(trip.bookings)) trip.bookings = [];

    const existingIdx = trip.bookings.findIndex(
      (b) => (bookingData.id && String(b.id) === String(bookingData.id)) || (clientId && b._clientId === clientId)
    );

    const merged = Object.assign(
      existingIdx >= 0 ? trip.bookings[existingIdx] : {},
      bookingData,
      {
        _clientId: clientId || (existingIdx >= 0 ? trip.bookings[existingIdx]._clientId : uid("BK")),
        _offlinePending: !bookingData.id
      }
    );

    if (existingIdx >= 0) {
      trip.bookings[existingIdx] = merged;
    } else {
      trip.bookings.push(merged);
    }
    saveDbLocal(d);
  }

  function applyParcelToLocal(parcelData, clientId) {
    const d = getDbRef();
    if (!d) return;
    if (!Array.isArray(d.parcels)) d.parcels = [];
    const idx = d.parcels.findIndex(
      (p) => (parcelData.id && String(p.id) === String(parcelData.id)) || (clientId && p._clientId === clientId)
    );
    const merged = Object.assign(
      idx >= 0 ? d.parcels[idx] : {},
      parcelData,
      {
        _clientId: clientId || (idx >= 0 ? d.parcels[idx]._clientId : uid("PC")),
        _offlinePending: !parcelData.id
      }
    );
    if (idx >= 0) d.parcels[idx] = merged;
    else d.parcels.unshift(merged);
    saveDbLocal(d);
  }

  async function isServerReachable() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch("/api/public-config", {
        method: "GET",
        cache: "no-store",
        credentials: "include",
        signal: ctrl.signal
      });
      clearTimeout(timer);
      return res.ok || res.status === 401 || res.status === 403;
    } catch (_) {
      clearTimeout(timer);
      return false;
    }
  }

  async function pullLatestState() {
    try {
      const res = await fetch("/api/trips", {
        method: "GET",
        cache: "no-store",
        credentials: "include"
      });
      if (!res.ok) return;
      const data = await res.json();
      const d = getDbRef();
      if (d && Array.isArray(data.trips)) {
        const pendingBookingsByTrip = {};
        for (const t of d.trips) {
          const unsynced = (t.bookings || []).filter((b) => b && b._offlinePending);
          if (unsynced.length) pendingBookingsByTrip[String(t.id)] = unsynced;
        }
        d.trips = data.trips.map((srvTrip) => {
          const extra = pendingBookingsByTrip[String(srvTrip.id)] || [];
          const existing = Array.isArray(srvTrip.bookings) ? srvTrip.bookings.slice() : [];
          for (const pb of extra) {
            const exists = existing.some((eb) => pb._clientId && eb._clientId === pb._clientId);
            if (!exists) existing.push(pb);
          }
          return Object.assign({}, srvTrip, { bookings: existing });
        });
        saveDbLocal(d);
      }
    } catch (_) {}

    try {
      const pRes = await fetch("/api/parcels", {
        method: "GET",
        cache: "no-store",
        credentials: "include"
      });
      if (!pRes.ok) return;
      const pData = await pRes.json();
      const d = getDbRef();
      if (d && Array.isArray(pData.parcels)) {
        const pendingParcels = (d.parcels || []).filter((p) => p && p._offlinePending);
        const mergedParcels = pData.parcels.slice();
        for (const pp of pendingParcels) {
          if (!mergedParcels.some((mp) => pp._clientId && mp._clientId === pp._clientId)) {
            mergedParcels.unshift(pp);
          }
        }
        d.parcels = mergedParcels;
        saveDbLocal(d);
      }
    } catch (_) {}
  }

  async function flushQueue() {
    if (SYNCING_LOCK.active) return;
    const online = await isServerReachable();
    if (!online) {
      renderSyncBadge();
      return;
    }

    SYNCING_LOCK.active = true;
    renderSyncBadge("syncing");

    let q = loadQueue();
    let syncedCount = 0;
    const remaining = [];

    for (const item of q) {
      try {
        const bodyObj = Object.assign({}, item.payload || {}, { _clientId: item.clientId });
        const res = await fetch(item.url, {
          method: item.method || "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(bodyObj)
        });

        if (res.ok) {
          let respJson = null;
          try { respJson = await res.json(); } catch (_) {}
          syncedCount += 1;

          if (item.kind === "booking" && item.meta && item.meta.tripId) {
            const srvBooking = (respJson && (respJson.booking || respJson.data)) || item.payload;
            applyBookingToLocalTrip(item.meta.tripId, Object.assign({}, srvBooking, { _offlinePending: false }), item.clientId);
          } else if (item.kind === "parcel") {
            const srvParcel = (respJson && (respJson.parcel || respJson.data)) || item.payload;
            applyParcelToLocal(Object.assign({}, srvParcel, { _offlinePending: false }), item.clientId);
          }
        } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
          // Tsy azo averina alefa raha tena nolavin'ny server (400/401/403/404/409)
          item.lastError = "HTTP " + res.status;
          item.attempts = (item.attempts || 0) + 1;
          remaining.push(item);
        } else {
          item.attempts = (item.attempts || 0) + 1;
          remaining.push(item);
        }
      } catch (_) {
        item.attempts = (item.attempts || 0) + 1;
        remaining.push(item);
      }
    }

    saveQueue(remaining);
    if (syncedCount > 0) {
      await pullLatestState();
      try { if (typeof render === "function") render(); } catch (_) {}
      try { if (typeof window.render === "function") window.render(); } catch (_) {}
      notifyUser("Voasynchronise ny angona " + syncedCount + " (réservation / colis / dia).");
    }

    SYNCING_LOCK.active = false;
    renderSyncBadge();
  }

  function ensureBadgeEl() {
    let el = document.getElementById("dm-offline-sync-pill");
    if (el) return el;
    el = document.createElement("button");
    el.type = "button";
    el.id = "dm-offline-sync-pill";
    el.style.cssText =
      "position:fixed;right:12px;bottom:12px;z-index:9999;padding:6px 12px;" +
      "border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;" +
      "box-shadow:0 4px 12px rgba(0,0,0,0.12);cursor:pointer;";
    el.addEventListener("click", () => flushQueue());
    if (document.body) document.body.appendChild(el);
    return el;
  }

  function renderSyncBadge(mode) {
    if (!document.body) return;
    const el = ensureBadgeEl();
    const pending = loadQueue().length;
    const online = typeof navigator !== "undefined" ? navigator.onLine !== false : true;

    if (mode === "syncing") {
      el.textContent = "Mi-synchroniser (" + pending + ")...";
      el.style.background = "#fef3c7";
      el.style.color = "#92400e";
      return;
    }

    if (!online) {
      el.textContent = "Offline • Miandry sync: " + pending;
      el.style.background = "#fee2e2";
      el.style.color = "#991b1b";
      return;
    }

    if (pending > 0) {
      el.textContent = "En ligne • Sync (" + pending + ") - Tsindrio";
      el.style.background = "#e0f2fe";
      el.style.color = "#075985";
      return;
    }

    el.textContent = "En ligne • Voasynchronise";
    el.style.background = "#dcfce7";
    el.style.color = "#166534";
  }

  // Intercepte fetch ho an'ny POST/PUT/PATCH/DELETE rehefa offline na tsy tratra ny server
  if (typeof window.fetch === "function" && !window.__dmFetchWrapped) {
    const nativeFetch = window.fetch.bind(window);
    window.__dmFetchWrapped = true;

    window.fetch = async function (input, init) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      const method = ((init && init.method) || (typeof input !== "string" && input && input.method) || "GET").toUpperCase();
      const isMutation = url.includes("/api/") && ["POST", "PUT", "PATCH", "DELETE"].includes(method);

      if (!isMutation) {
        return nativeFetch(input, init);
      }

      let parsedBody = {};
      if (init && typeof init.body === "string") {
        try { parsedBody = JSON.parse(init.body); } catch (_) {}
      }

      const bookMatch = url.match(/\/api\/trips\/([^/]+)\/bookings$/);
      const parcelMatch = url.endsWith("/api/parcels") && method === "POST";

      try {
        const res = await nativeFetch(input, init);
        if (res.ok) {
          if (bookMatch) {
            try {
              const clone = await res.clone().json();
              const bk = (clone && (clone.booking || clone.data)) || parsedBody;
              applyBookingToLocalTrip(bookMatch[1], Object.assign({}, bk, { _offlinePending: false }), parsedBody._clientId);
            } catch (_) {}
          } else if (parcelMatch) {
            try {
              const clone = await res.clone().json();
              const pc = (clone && (clone.parcel || clone.data)) || parsedBody;
              applyParcelToLocal(Object.assign({}, pc, { _offlinePending: false }), parsedBody._clientId);
            } catch (_) {}
          }
        }
        return res;
      } catch (err) {
        const clientId = (parsedBody && parsedBody._clientId) || uid("OFF");
        if (bookMatch) {
          const tripId = bookMatch[1];
          const localBooking = Object.assign(
            {
              id: "OFF_" + Date.now(),
              createdAt: new Date().toISOString(),
              status: "Voaray (Offline)"
            },
            parsedBody,
            { _offlinePending: true, _clientId: clientId }
          );
          applyBookingToLocalTrip(tripId, localBooking, clientId);
          enqueueAction({
            clientId,
            kind: "booking",
            method,
            url,
            payload: parsedBody,
            meta: { tripId }
          });
          notifyUser("Tsy misy connexion: voatahiry offline ny réservation, ho synchronisé rehefa en ligne.");
          return new Response(JSON.stringify({ ok: true, offlineQueued: true, booking: localBooking }), {
            status: 202,
            headers: { "Content-Type": "application/json" }
          });
        }

        if (parcelMatch) {
          const localParcel = Object.assign(
            {
              id: "OFF_P_" + Date.now(),
              status: "Voaray tao amin'ny guichet (Offline)",
              updated: new Date().toISOString()
            },
            parsedBody,
            { _offlinePending: true, _clientId: clientId }
          );
          applyParcelToLocal(localParcel, clientId);
          enqueueAction({
            clientId,
            kind: "parcel",
            method,
            url,
            payload: parsedBody,
            meta: {}
          });
          notifyUser("Tsy misy connexion: voatahiry offline ny colis, ho synchronisé rehefa en ligne.");
          return new Response(JSON.stringify({ ok: true, offlineQueued: true, parcel: localParcel }), {
            status: 202,
            headers: { "Content-Type": "application/json" }
          });
        }

        enqueueAction({
          clientId,
          kind: "generic",
          method,
          url,
          payload: parsedBody,
          meta: {}
        });
        notifyUser("Voatahiry ao amin'ny queue offline ny asa.");
        return new Response(JSON.stringify({ ok: true, offlineQueued: true }), {
          status: 202,
          headers: { "Content-Type": "application/json" }
        });
      }
    };
  }

  window.addEventListener("online", () => {
    renderSyncBadge();
    flushQueue();
  });

  window.addEventListener("offline", () => {
    renderSyncBadge();
  });

  setInterval(() => {
    if (loadQueue().length > 0) flushQueue();
  }, 15000);

  if (document.readyState !== "loading") {
    renderSyncBadge();
    flushQueue();
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      renderSyncBadge();
      flushQueue();
    });
  }

  window.DiaMoraOfflineSync = {
    enqueue: enqueueAction,
    flush: flushQueue,
    pull: pullLatestState,
    pendingCount: () => loadQueue().length
  };
})();
`;

fs.writeFileSync("offline-sync.js", syncCode.trim() + "\n", "utf8");

if (fs.existsSync("index.html")) {
  let html = fs.readFileSync("index.html", "utf8");
  if (!html.includes("offline-sync.js")) {
    html = html.replace(/<\/body>/i, '  <script src="offline-sync.js"></script>\n</body>');
    fs.writeFileSync("index.html", html, "utf8");
  }
}

if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'diamora-v" + Date.now() + "'");
  if (!sw.includes("offline-sync.js")) {
    sw = sw.replace(/(\[\s*)/, '$1"./offline-sync.js", ');
  }
  fs.writeFileSync("sw.js", sw, "utf8");
}

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "offline-sync.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}

console.log("Vita ny offline-sync.js ary voakopia ao amin'ny www/.");
