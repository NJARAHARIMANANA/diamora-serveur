const $=s=>document.querySelector(s);let pending=[];
function msg(text,bad=false){let e=$('#error');e.textContent=text;e.style.color=bad?'#b64d44':'#176b52'}
async function request(url,method='GET',data){let r=await fetch(url,{method,headers:{'x-admin-token':$('#token').value,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store'}),x=await r.json().catch(()=>({error:'Tsy nahazo valiny.'}));if(!r.ok)throw Error(x.error||'Nisy olana.');return x}
function element(tag,cls,text){let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
async function load(){try{msg('');pending=await request('/api/admin/pending');draw();msg('Hita ny fangatahana mbola miandry.')}catch(e){msg(e.message,true)}}
function draw(){let a=$('#accounts'),l=$('#licenses');a.replaceChildren();l.replaceChildren();if(!pending.accounts.length)a.append(element('div','card muted','Tsy misy kaonty miandry.'));pending.accounts.forEach(x=>{let card=element('article','card'),row=element('div','row'),info=element('div');info.append(element('b','',x.name),element('div','muted',x.role+' · '+x.coop+(x.workplace?' · '+x.workplace:'')),element('div','muted',x.phone+' · Fiara '+(x.vehicle||'—')));row.append(info);card.append(row);for(const [key,label] of [['idFront','CIN recto'],['idBack','CIN verso'],['coopAuthorization','Autorisation koperativa'],['driverLicense','Permis de conduire'],['vehiclePhoto','Sarin’ny fiara'],['selfie','Selfie']]){let src=x[key];if(typeof src==='string'&&src.startsWith('data:image/jpeg;base64,')){let wrap=element('div','muted',label);let doc=document.createElement('img');doc.src=src;doc.alt=label;doc.style='width:130px;height:100px;object-fit:cover;border-radius:10px;margin:8px 8px 0 0';wrap.append(doc);card.append(wrap)}}let btn=element('button','btn','Hamarino ary ekena');btn.style.marginTop='12px';btn.onclick=async()=>{if(!confirm('Efa nohamarinina ny antontan-taratasy, selfie, fiara ary koperativa ve?'))return;try{await request('/api/admin/approve-account','POST',{phone:x.phone});await load()}catch(e){msg(e.message,true)}};card.append(btn);a.append(card)});
if(!pending.licenseRequests.length)l.append(element('div','card muted','Tsy misy fandoavana miandry.'));pending.licenseRequests.forEach(x=>{let card=element('article','card'),row=element('div','row'),info=element('div');info.append(element('b','',x.phone),element('div','muted','Ref '+x.id+' · '+new Intl.NumberFormat('fr-FR').format(x.amount)+' Ar'),element('div','muted','Mobile Money: '+x.reference));row.append(info);let days=document.createElement('input');days.type='number';days.min='1';days.max='366';days.value='30';days.setAttribute('aria-label','Isan’ny andro licence');days.style='width:100px;padding:9px;border:1px solid #dfe6e1;border-radius:9px';row.append(days);card.append(row);let btn=element('button','btn','Hamarino ary alefaso ny licence');btn.style.marginTop='12px';btn.onclick=async()=>{if(!confirm('Voamarina tamin’ny kaonty Mobile Money ofisialy ve ny fandoavana?'))return;try{await request('/api/admin/activate-license','POST',{phone:x.phone,days:+days.value,requestId:x.id});await load()}catch(e){msg(e.message,true)}};card.append(btn);l.append(card)})}
$('#adminform').onsubmit=e=>{e.preventDefault();load()};
/* DIAMORA_ADMIN_ROUTES_FIXED */
(function(){
  const $ = (s) => document.querySelector(s);
  function setMsg(t, bad = false){
    const e = $("#error");
    if (e) { e.textContent = t; e.style.color = bad ? "#b64d44" : "#176b52"; }
  }
  async function admFetch(url, method = "GET", bodyObj){
    const tokEl = $("#token");
    const tok = tokEl ? tokEl.value.trim() : "";
    const res = await fetch(url, {
      method,
      headers: {
        "x-admin-token": tok,
        "Authorization": "Bearer " + tok,
        ...(bodyObj ? { "Content-Type": "application/json" } : {})
      },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined,
      cache: "no-store"
    });
    const data = await res.json().catch(() => ({ error: "Tsy nahazo valiny avy amin'ny serveur." }));
    if (!res.ok) throw new Error(data.error || "Nisy olana.");
    return data;
  }
  async function loadPending(){
    try {
      setMsg("");
      const data = await admFetch("/api/admin/accounts");
      const accs = Array.isArray(data.accounts) ? data.accounts : [];
      const pendingList = accs.filter(a => a.approved === false || a.approvedByAdmin === false);
      const listContainer = $("#list") || $("#pending") || document.body;
      if (!pendingList.length) {
        setMsg("Tsy misy kaonty mbola miandry fankatoavana.");
      } else {
        setMsg("Hita ny kaonty miandry fankatoavana (" + pendingList.length + ").");
      }
      if ($("#list")) {
        $("#list").innerHTML = accs.map(a => {
          const ok = a.approved !== false;
          return '<div class="card" style="padding:10px;margin:8px 0;border:1px solid #cbd5e1;border-radius:10px;">' +
            '<b>' + String(a.name || "") + '</b> (' + String(a.role || "") + ') ? ' + String(a.phone || "") +
            ' ? <span>' + (ok ? "Voamarina" : "Miandry") + '</span> ' +
            '<button type="button" data-id="' + String(a.id || "") + '" data-next="' + (!ok) + '">' + (ok ? "Hanafoana" : "Hankatoavina") + '</button>' +
          '</div>';
        }).join("");
        $("#list").querySelectorAll("button[data-id]").forEach(btn => {
          btn.onclick = async () => {
            try {
              await admFetch("/api/admin/accounts/" + encodeURIComponent(btn.dataset.id) + "/approve", "POST", { approved: btn.dataset.next === "true" });
              setMsg("Voarakitra ny fanov?na.");
              loadPending();
            } catch (e) { setMsg(e.message, true); }
          };
        });
      }
      void listContainer;
    } catch (e) {
      setMsg(e.message, true);
    }
  }
  window.addEventListener("DOMContentLoaded", () => {
    const btn = $("#load") || $("button");
    if (btn) btn.addEventListener("click", (ev) => { ev.preventDefault(); loadPending(); });
  });
})();
