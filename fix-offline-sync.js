const fs = require("fs");
const path = require("path");

const code = `
/* DIAMORA_OFFLINE_FIRST_SYNC_V1 */
(function () {
  const QUEUE_KEY = "diamora_offline_queue_v1";
  const SNAPSHOT_KEY = "diamora_offline_snapshot_v1";
  let syncing = false;

  function uid(p) {
    return (p || "S") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function loadQ() {
    try {
      const r = localStorage.getItem(QUEUE_KEY);
      const a = r ? JSON.parse(r) : [];
      return Array.isArray(a) ? a : [];
    } catch (_) {
      return [];
    }
  }

  function saveQ(q) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(Array.isArray(q) ? q : [])); } catch (_) {}
  }

  function getDb() {
    try { if (typeof db !== "undefined" && db) return db; } catch (_) {}
    return window.db || null;
  }

  function saveDb(d) {
    if (!d) return;
    try { if (typeof save === "function") save(d); } catch (_) {}
    try { if (typeof window.save === "function") window.save(d); } catch (_) {}
    try { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ t: Date.now(), db: d })); } catch (_) {}
  }

  function msgToast(m) {
    try { if (typeof toast === "function") { toast(m); return; } } catch (_) {}
    try { if (typeof window.toast === "function") { window.toast(m); return; } } catch (_) {}
  }

  function pushQueue(item) {
    const q = loadQ();
    q.push({
      clientId: item.clientId || uid("OP"),
      kind: item.kind || "generic",
      method: item.method || "POST",
      url: item.url,
      payload: item.payload || {},
      meta: item.meta || {},
      attempts: 0,
      createdAt: new Date().toISOString()
    });
    saveQ(q);
    drawBadge();
  }

  function putBookingLocal(tripId, bData, clientId) {
    const d = getDb();
    if (!d || !Array.isArray(d.trips)) return;
    const t = d.trips.find((x) => String(x.id) === String(tripId));
    if (!t) return;
    if (!Array.isArray(t.bookings)) t.bookings = [];
    const cid = clientId || (bData && bData._clientId) || uid("BK");
    const i = t.bookings.findIndex((b) => (bData && bData.id && String(b.id) === String(bData.id)) || (b && b._clientId === cid));
    const rec = Object.assign(i >= 0 ? t.bookings[i] : {}, bData || {}, {
      _clientId: cid,
      _offlinePending: !(bData && bData.id && String(bData.id).indexOf("OFF_") !== 0)
    });
    if (i >= 0) t.bookings[i] = rec;
    else t.bookings.push(rec);
    saveDb(d);
  }

  function putParcelLocal(pData, clientId) {
    const d = getDb();
    if (!d) return;
    if (!Array.isArray(d.parcels)) d.parcels = [];
    const cid = clientId || (pData && pData._clientId) || uid("PC");
    const i = d.parcels.findIndex((p) => (pData && pData.id && String(p.id) === String(pData.id)) || (p && p._clientId === cid));
    const rec = Object.assign(i >= 0 ? d.parcels[i] : {}, pData || {}, {
      _clientId: cid,
      _offlinePending: !(pData && pData.id && String(pData.id).indexOf("OFF_P_") !== 0)
    });
    if (i >= 0) d.parcels[i] = rec;
    else d.parcels.unshift(rec);
    saveDb(d);
  }

  async function canReachServer() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    const ac = new AbortController();
    const tm = setTimeout(() => ac.abort(), 3500);
    try {
      const r = await fetch("/api/public-config", { method: "GET", cache: "no-store", credentials: "include", signal: ac.signal });
      clearTimeout(tm);
      return r.ok || r.status === 401 || r.status === 403;
    } catch (_) {
      clearTimeout(tm);
      return false;
    }
  }

  async function syncFromServer() {
    try {
      const r = await fetch("/api/trips", { method: "GET", cache: "no-store", credentials: "include" });
      if (r.ok) {
        const j = await r.json();
        const d = getDb();
        if (d && Array.isArray(j.trips)) {
          const pend = {};
          for (const t of d.trips) {
            const u = (t.bookings || []).filter((b) => b && b._offlinePending);
            if (u.length) pend[String(t.id)] = u;
          }
          d.trips = j.trips.map((st) => {
            const ex = Array.isArray(st.bookings) ? st.bookings.slice() : [];
            for (const pb of (pend[String(st.id)] || [])) {
              if (!ex.some((eb) => pb._clientId && eb._clientId === pb._clientId)) ex.push(pb);
            }
            return Object.assign({}, st, { bookings: ex });
          });
          saveDb(d);
        }
      }
    } catch (_) {}

    try {
      const pr = await fetch("/api/parcels", { method: "GET", cache: "no-store", credentials: "include" });
      if (pr.ok) {
        const pj = await pr.json();
        const d = getDb();
        if (d && Array.isArray(pj.parcels)) {
          const up = (d.parcels || []).filter((p) => p && p._offlinePending);
          const m = pj.parcels.slice();
          for (const pp of up) {
            if (!m.some((mp) => pp._clientId && mp._clientId === pp._clientId)) m.unshift(pp);
          }
          d.parcels = m;
          saveDb(d);
        }
      }
    } catch (_) {}
  }

  async function flush() {
    if (syncing) return;
    if (!(await canReachServer())) {
      drawBadge();
      return;
    }
    syncing = true;
    drawBadge("syncing");

    const q = loadQ();
    const keep = [];
    let okCount = 0;

    for (const it of q) {
      try {
        const body = Object.assign({}, it.payload || {}, { _clientId: it.clientId });
        const res = await fetch(it.url, {
          method: it.method || "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body)
        });
        if (res.ok) {
          okCount += 1;
          let rj = null;
          try { rj = await res.json(); } catch (_) {}
          if (it.kind === "booking" && it.meta && it.meta.tripId) {
            const bk = (rj && (rj.booking || rj.data)) || Object.assign({}, it.payload, { id: "SRV_" + Date.now() });
            putBookingLocal(it.meta.tripId, Object.assign({}, bk, { _offlinePending: false }), it.clientId);
          } else if (it.kind === "parcel") {
            const pc = (rj && (rj.parcel || rj.data)) || Object.assign({}, it.payload, { id: "SRV_P_" + Date.now() });
            putParcelLocal(Object.assign({}, pc, { _offlinePending: false }), it.clientId);
          }
        } else {
          it.attempts = (it.attempts || 0) + 1;
          keep.push(it);
        }
      } catch (_) {
        it.attempts = (it.attempts || 0) + 1;
        keep.push(it);
      }
    }

    saveQ(keep);
    if (okCount > 0) {
      await syncFromServer();
      try { if (typeof render === "function") render(); } catch (_) {}
      try { if (typeof window.render === "function") window.render(); } catch (_) {}
      msgToast("Voasynchronise " + okCount + ".");
    }
    syncing = false;
    drawBadge();
  }

  function drawBadge(state) {
    if (!document.body) return;
    let el = document.getElementById("dm-offline-sync-pill");
    if (!el) {
      el = document.createElement("button");
      el.type = "button";
      el.id = "dm-offline-sync-pill";
      el.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:9999;padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;font-size:12px;font-weight:700;cursor:pointer;";
      el.addEventListener("click", () => flush());
      document.body.appendChild(el);
    }
    const n = loadQ().length;
    const on = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
    if (state === "syncing") {
      el.textContent = "Sync (" + n + ")...";
      el.style.background = "#fef3c7";
      el.style.color = "#92400e";
    } else if (!on) {
      el.textContent = "Offline (" + n + ")";
      el.style.background = "#fee2e2";
      el.style.color = "#991b1b";
    } else if (n > 0) {
      el.textContent = "En ligne - Sync (" + n + ")";
      el.style.background = "#e0f2fe";
      el.style.color = "#075985";
    } else {
      el.textContent = "En ligne - OK";
      el.style.background = "#dcfce7";
      el.style.color = "#166534";
    }
  }

  if (typeof window.fetch === "function" && !window.__dmFetchWrapped) {
    const origFetch = window.fetch.bind(window);
    window.__dmFetchWrapped = true;
    window.fetch = async function (inp, init) {
      const url = typeof inp === "string" ? inp : (inp && inp.url) || "";
      const method = ((init && init.method) || (typeof inp !== "string" && inp && inp.method) || "GET").toUpperCase();
      const mut = url.indexOf("/api/") !== -1 && (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE");
      if (!mut) return origFetch(inp, init);

      let payload = {};
      if (init && typeof init.body === "string") {
        try { payload = JSON.parse(init.body); } catch (_) {}
      }
      const bMatch = url.match(/\/api\/trips\/([^/]+)\/bookings$/);
      const pMatch = url.endsWith("/api/parcels") && method === "POST";

      try {
        const res = await origFetch(inp, init);
        if (res.ok && bMatch) {
          try {
            const cj = await res.clone().json();
            const bk = (cj && (cj.booking || cj.data)) || payload;
            putBookingLocal(bMatch[1], Object.assign({}, bk, { _offlinePending: false }), payload._clientId);
          } catch (_) {}
        } else if (res.ok && pMatch) {
          try {
            const cpj = await res.clone().json();
            const pc = (cpj && (cpj.parcel || cpj.data)) || payload;
            putParcelLocal(Object.assign({}, pc, { _offlinePending: false }), payload._clientId);
          } catch (_) {}
        }
        return res;
      } catch (_) {
        const cid = (payload && payload._clientId) || uid("OFF");
        if (bMatch) {
          const lb = Object.assign({ id: "OFF_" + Date.now(), status: "Voaray (Offline)" }, payload, { _offlinePending: true, _clientId: cid });
          putBookingLocal(bMatch[1], lb, cid);
          pushQueue({ clientId: cid, kind: "booking", method, url, payload, meta: { tripId: bMatch[1] } });
          msgToast("Voatahiry offline ny reservation.");
          return new Response(JSON.stringify({ ok: true, offlineQueued: true, booking: lb }), { status: 202, headers: { "Content-Type": "application/json" } });
        }
        if (pMatch) {
          const lp = Object.assign({ id: "OFF_P_" + Date.now(), status: "Voaray (Offline)" }, payload, { _offlinePending: true, _clientId: cid });
          putParcelLocal(lp, cid);
          pushQueue({ clientId: cid, kind: "parcel", method, url, payload });
          msgToast("Voatahiry offline ny colis.");
          return new Response(JSON.stringify({ ok: true, offlineQueued: true, parcel: lp }), { status: 202, headers: { "Content-Type": "application/json" } });
        }
        pushQueue({ clientId: cid, kind: "generic", method, url, payload });
        msgToast("Voatahiry offline.");
        return new Response(JSON.stringify({ ok: true, offlineQueued: true }), { status: 202, headers: { "Content-Type": "application/json" } });
      }
    };
  }

  window.addEventListener("online", () => { drawBadge(); flush(); });
  window.addEventListener("offline", () => { drawBadge(); });
  setInterval(() => { if (loadQ().length > 0) flush(); }, 15000);

  if (document.readyState !== "loading") { drawBadge(); flush(); }
  else document.addEventListener("DOMContentLoaded", () => { drawBadge(); flush(); });

  window.DiaMoraOfflineSync = { flush, pull: syncFromServer, pendingCount: () => loadQ().length };
})();
`;

fs.writeFileSync("offline-sync.js", code.trim() + "\n", "utf8");
const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "offline-sync.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}
console.log("Vita madio ny offline-sync.js.");
