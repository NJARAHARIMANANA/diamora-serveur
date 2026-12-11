/* DIAMORA_DUAL_ADMIN_V1 */
(function(){
  const $ = (s) => document.querySelector(s);
  function esc(v){
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function setValMsg(t, bad = false){
    const e = $("#error");
    if (e) { e.textContent = t; e.style.color = bad ? "#b64d44" : "#176b52"; }
  }
  function setFinMsg(t, bad = false){
    const e = $("#finMsg");
    if (e) { e.textContent = t; e.style.color = bad ? "#b64d44" : "#176b52"; }
  }
  async function callApi(url, token, method = "GET", bodyObj){
    const res = await fetch(url, {
      method,
      headers: {
        "x-admin-token": token,
        "Authorization": "Bearer " + token,
        ...(bodyObj ? { "Content-Type": "application/json" } : {})
      },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined,
      cache: "no-store"
    });
    const data = await res.json().catch(() => ({ error: "Tsy nahazo valiny avy amin'ny serveur." }));
    if (!res.ok) throw new Error(data.error || "Nisy olana.");
    return data;
  }

  async function loadAccounts(){
    const tok = ($("#token")?.value || "").trim();
    if (!tok) return setValMsg("Ampidiro aloha ny token fankatoavana kaonty.", true);
    try {
      setValMsg("Mampiakatra lisitry ny kaonty...");
      const data = await callApi("/api/admin/accounts", tok, "GET");
      const accs = Array.isArray(data.accounts) ? data.accounts : [];
      const pending = accs.filter(a => a.approved === false || a.approvedByAdmin === false);
      setValMsg(pending.length
        ? "Kaonty miandry fankatoavana: " + pending.length + " (Fitambarany: " + accs.length + ")"
        : "Tsy misy kaonty miandry fankatoavana (Fitambarany: " + accs.length + ").");
      const box = $("#list");
      if (box) {
        box.innerHTML = accs.map(a => {
          const ok = a.approved !== false;
          return '<div class="card" style="padding:12px;margin:0">' +
            '<div><b>' + esc(a.name || "Kaonty") + '</b> ? <span class="badge">' + esc(a.role || "") + '</span></div>' +
            '<div class="muted">' + esc(a.phone || "") + (a.coop ? ' ? ' + esc(a.coop) : '') + (a.plate ? ' ? ' + esc(a.plate) : '') + '</div>' +
            '<div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
              '<span>Sata: <b>' + (ok ? "Voamarina" : "Miandry") + '</b></span>' +
              '<button type="button" class="btn small ' + (ok ? "secondary" : "") + '" data-id="' + esc(a.id || "") + '" data-next="' + (!ok) + '">' + (ok ? "Hanafoana" : "Hankatoavina") + '</button>' +
            '</div>' +
          '</div>';
        }).join("");
        box.querySelectorAll("button[data-id]").forEach(btn => {
          btn.onclick = async () => {
            try {
              await callApi("/api/admin/accounts/" + encodeURIComponent(btn.dataset.id) + "/approve", tok, "POST", { approved: btn.dataset.next === "true" });
              setValMsg("Voarakitra ny fankatoavana kaonty.");
              loadAccounts();
            } catch (err) {
              setValMsg(err.message, true);
            }
          };
        });
      }
    } catch (err) {
      setValMsg(err.message, true);
    }
  }

  async function loadCodes(){
    const tok = ($("#finToken")?.value || "").trim();
    if (!tok) return setFinMsg("Ampidiro aloha ny token Admin Abonnement / Code.", true);
    try {
      const data = await callApi("/api/admin/codes", tok, "GET");
      const codes = Array.isArray(data.codes) ? data.codes : [];
      setFinMsg("Code voarakitra: " + codes.length);
      const box = $("#codesList");
      if (box) {
        box.innerHTML = codes.length ? codes.map(c =>
          '<div class="card" style="padding:12px;margin:0">' +
            '<div><b>' + esc(c.code) + '</b> ? <span class="badge">' + esc(c.days) + ' andro</span> ? <span class="muted">' + esc(c.role || "all") + '</span></div>' +
            (c.note ? '<div class="muted">' + esc(c.note) + '</div>' : '') +
            '<div class="muted">Lany fe-potoana: ' + esc(String(c.expiresAt || "").slice(0, 10)) + '</div>' +
          '</div>'
        ).join("") : '<div class="empty">Mbola tsy misy code voaforona.</div>';
      }
    } catch (err) {
      setFinMsg(err.message, true);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    const valForm = $("#adminform");
    if (valForm) valForm.addEventListener("submit", (e) => { e.preventDefault(); loadAccounts(); });
    const loadBtn = $("#load");
    if (loadBtn) loadBtn.addEventListener("click", (e) => { if (!valForm) { e.preventDefault(); loadAccounts(); } });

    const finForm = $("#financeForm");
    if (finForm) {
      finForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const tok = ($("#finToken")?.value || "").trim();
        const days = Number($("#codeDays")?.value || 30);
        const role = $("#codeRole")?.value || "all";
        const note = ($("#codeNote")?.value || "").trim();
        if (!tok) return setFinMsg("Ampidiro aloha ny token Admin Abonnement / Code.", true);
        try {
          const out = await callApi("/api/admin/codes/generate", tok, "POST", { days, role, note });
          setFinMsg("Code voaforona: " + (out.codeEntry?.code || ""));
          await loadCodes();
        } catch (err) {
          setFinMsg(err.message, true);
        }
      });
    }
    const loadCodesBtn = $("#loadCodesBtn");
    if (loadCodesBtn) loadCodesBtn.addEventListener("click", () => loadCodes());
  });
})();
