const fs = require("fs");

// 1. Style chauffeur ao amin'ny styles.css
if (fs.existsSync("styles.css")) {
  let css = fs.readFileSync("styles.css", "utf8");
  if (!css.includes(".seat.driver")) {
    css += "\n.seat.driver{background:#1f2937;color:#fff;border-color:#111827;cursor:not-allowed;font-weight:600;opacity:.92}\n";
    fs.writeFileSync("styles.css", css, "utf8");
    console.log("OK: styles.css");
  }
}

// 2. server.js: workplace ao amin'ny publicUser + guichet manankatoa chauffeur + chauffeur mahita ny anarany ihany
let s = fs.readFileSync("server.js", "utf8");
s = s.replace(
  "function publicUser(a){return {id:a.id,name:a.name,phone:a.phone,role:a.role,coop:a.coop,vehicle:a.vehicle||'',selfie:!!a.selfie,trialUntil:a.trialUntil||null,subUntil:a.subUntil||null}}",
  "function publicUser(a){return {id:a.id,name:a.name,phone:a.phone,role:a.role,coop:a.coop,workplace:a.workplace||'',vehicle:a.vehicle||'',selfie:!!a.selfie,trialUntil:a.trialUntil||null,subUntil:a.subUntil||null}}"
);
s = s.replace(
  "accounts:db.accounts.filter(a=>['guichet','driver','parcelDriver'].includes(a.role)&&!a.approved)",
  "accounts:db.accounts.filter(a=>a.role==='guichet'&&!a.approved)"
);
s = s.replace(
  "if(!['guichet','driver','parcelDriver'].includes(a.role))return send(res,400,{error:'Kaonty mpiasa ihany no mila fankatoavan’ny Admin.'});",
  "if(a.role!=='guichet')return send(res,400,{error:'Kaonty guichetier ihany no ankatoavin’ny Admin.'});"
);
s = s.replace(
  "function ownTrip(db,u,t){return t&&t.coop===u.coop&&(['guichet'].includes(u.role)||(u.vehicle&&t.vehicle===u.vehicle))}",
  "function ownTrip(db,u,t){if(!t||t.coop!==u.coop)return false;if(u.role==='guichet')return true;if(u.role==='driver'||u.role==='parcelDriver'){return (!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle)}return false}"
);
s = s.replace(
  "else if(u.role==='driver'||u.role==='parcelDriver')x.bookings=x.bookings.filter(b=>b.status==='confirmed').map(b=>({name:b.name,seat:b.seat,count:b.count,paid:b.paid,status:b.status}));",
  "else if(u.role==='driver'||u.role==='parcelDriver'){let mine=(!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle);x.bookings=mine?x.bookings.filter(b=>b.status==='confirmed').map(b=>({name:b.name,seat:b.seat,count:b.count,paid:b.paid,status:b.status})):[]}"
);

const gRoutes = `
if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){let u=auth(req);if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany.'});let db=load();return send(res,200,{accounts:db.accounts.filter(a=>['driver','parcelDriver'].includes(a.role)&&a.coop===u.coop&&!a.approved).map(publicUser)})}
if(req.method==='POST'&&p==='/api/guichet/approve-driver'){let u=auth(req);if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany.'});let v=await body(req),db=load(),ph=phone(v.phone),a=db.accounts.find(x=>x.phone===ph);if(!a)return send(res,404,{error:'Tsy hita ny kaonty.'});if(!['driver','parcelDriver'].includes(a.role))return send(res,400,{error:'Kaonty chauffeur ihany.'});if(a.coop!==u.coop)return send(res,403,{error:'Tsy mitovy koperativa.'});a.approved=true;a.trialUntil=a.trialUntil||new Date(Date.now()+90*86400000).toISOString();audit(db,u,'driver_approved',a.id);save(db);return send(res,200,{ok:true,account:publicUser(a)})}
`;
if (!s.includes("/api/guichet/approve-driver")) {
  s = s.replace("if(req.method==='POST'&&p==='/api/admin/approve-account'){", gRoutes + "\nif(req.method==='POST'&&p==='/api/admin/approve-account'){");
}
fs.writeFileSync("server.js", s, "utf8");
console.log("OK: server.js");

// 3. app.js: seatgrid vaovao + commune/distrika + guichetier workplace & fankatoavana chauffeur
let a = fs.readFileSync("app.js", "utf8");

const newSeatGrid = `function seatgrid(t,read,showNames){let map=occupiedMap(t),per=Math.max(1,+t.perBench||4),total=Math.max(2,+t.seats||0),html='<div class="seatfront">EO ALOHA · '+esc(t.vehicle)+'</div><div class="seatrows">';html+='<div class="seatrow front" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button type="button" class="seat driver" disabled>Chauffeur</button>'+seatCell(1,map,read,showNames)+(total>=2?seatCell(2,map,read,showNames):'')+'</div>';let remain=Math.max(0,total-2),rows=Math.ceil(remain/per);for(let r=0;r<rows;r++){html+='<div class="seatrow" style="grid-template-columns:repeat('+per+',minmax(0,1fr))">';for(let c=0;c<per;c++){let n=3+r*per+c;if(n>total)html+='<div></div>';else html+=seatCell(n,map,read,showNames)}html+='</div>'}html+='</div>';return html}`;

a = a.replace(/function seatgrid\(t,read,showNames\)\{[\s\S]*?return html\}/, newSeatGrid);

const mgHelper = `
const DEFAULT_MG_PLACES=["Antananarivo Renivohitra","Antananarivo Atsimondrano","Antananarivo Avaradrano","Ambohidratrimo","Andramasina","Anjozorobe","Ankazobe","Manjakandriana","Antsirabe I","Antsirabe II","Ambatolampy","Antanifotsy","Betafo","Faratsiho","Mandoto","Toamasina I","Toamasina II","Ambatondrazaka","Amparafaravola","Andilamena","Anosibe An'ala","Fenoarivo Atsinanana","Maroantsetra","Mananara Avaratra","Sainte-Marie","Vatomandry","Mahanoro","Brickaville","Mahajanga I","Mahajanga II","Ambato-Boeni","Marovoay","Mitsinjo","Soalala","Maevatanana","Kandreho","Tsaratanana","Port-Bergé","Mampikony","Mandritsara","Befandriana-Avaratra","Antsohihy","Analalava","Bealanana","Fianarantsoa I","Fianarantsoa II","Ambalavao","Ambohimahasoa","Ikalamavony","Lalangina","Vohibato","Ambositra","Ambatofinandrahana","Fandriana","Manandriana","Manakara","Vohipeno","Farafangana","Vangaindrano","Midongy-Atsimo","Befotaka","Nosy Varika","Mananjary","Ifanadiana","Toliara I","Toliara II","Amboasary-Atsimo","Ambovombe-Androy","Bekily","Beloha","Tsihombe","Betioky-Atsimo","Ampanihy-Ouest","Ankazoabo","Benenitra","Beroroha","Morombe","Sakaraha","Morondava","Belo sur Tsiribihina","Mahabo","Manja","Miandrivazo","Antsiranana I","Antsiranana II","Ambanja","Ambilobe","Nosy Be","Sambava","Antalaha","Andapa","Vohemar"];
function getMgPlaces(){try{const x=JSON.parse(localStorage.getItem("diamora_custom_places")||"[]");return Array.from(new Set([...DEFAULT_MG_PLACES,...(Array.isArray(x)?x:[])]))}catch{return DEFAULT_MG_PLACES.slice()}}
function addCustomPlace(n){const c=String(n||"").trim();if(!c)return;const p=getMgPlaces();if(!p.some(v=>v.toLowerCase()===c.toLowerCase())){const x=p.filter(v=>!DEFAULT_MG_PLACES.includes(v));x.push(c);localStorage.setItem("diamora_custom_places",JSON.stringify(x))}}
async function openPendingDrivers(){try{const res=await apiReq('/api/guichet/pending-drivers');const list=res.accounts||[];const rows=list.length?list.map(u=>'<div class="trip"><div><b>'+esc(u.name)+'</b><div class="muted">'+esc(u.phone)+' · '+esc(u.vehicle||'')+' · '+(u.role==='parcelDriver'?'Chauffeur colis':'Chauffeur taxi-brousse')+'</div></div><button type="button" class="btn small" data-approve-driver="'+esc(u.phone)+'">Hankatoa</button></div>').join(''):'<div class="empty">Tsy misy chauffeur miandry fankatoavana.</div>';modal('Chauffeur miandry fankatoavana',rows,'Hiverina',d=>d.close());Array.from(document.querySelectorAll('[data-approve-driver]')).forEach(b=>b.onclick=async()=>{b.disabled=true;try{await apiReq('/api/guichet/approve-driver','POST',{phone:b.dataset.approveDriver});toast('Voamarina ny kaonty chauffeur.');$('#modal').close();openPendingDrivers()}catch(e){toast(e.message);b.disabled=false}})}catch(e){toast(e.message)}}
`;

if (!a.includes("DEFAULT_MG_PLACES")) {
  a = a.replace("function newTrip(){", mgHelper + "\nfunction newTrip(){");
}

a = a.replace(
  "function newTrip(){if(db.user.role!=='guichet')return toast('Guichetier ihany no mamorona dia.');let today=new Date().toISOString().slice(0,10);modal('Mamorona dia','<form id=\"tf\"><div class=\"formgrid\">",
  "function newTrip(){if(db.user.role!=='guichet')return toast('Guichetier ihany no mamorona dia.');let today=new Date().toISOString().slice(0,10),wp=db.user.workplace||db.user.coop||'',opts=getMgPlaces().map(p=>'<option value=\"'+esc(p)+'\"></option>').join('');modal('Mamorona dia','<form id=\"tf\"><div class=\"formgrid\">"
);

a = a.replace(
  '<div class="field"><label>Fiaingana</label><input name="from" required></div><div class="field"><label>Toerana haleha</label><input name="to" required></div>',
  '<div class="field"><label>Guichetier</label><input name="guichetName" value="\'+esc(db.user.name||\'\')+\'" readonly></div><div class="field"><label>Toerana iaingana</label><input name="from" value="\'+esc(wp)+\'" required></div><div class="field"><label>Toerana haleha (Commune / Distrika)</label><div style="display:flex;gap:6px"><input name="to" id="toinput" list="mgplaceslist" required placeholder="Safidio na soraty" style="flex:1"><button type="button" class="btn small secondary" id="addplacebtn">+ Manampy toerana</button></div><datalist id="mgplaceslist">\'+opts+\'</datalist></div>'
);

a = a.replace(
  "let x=Object.fromEntries(new FormData($('#tf')));",
  "let x=Object.fromEntries(new FormData($('#tf')));x.guichetName=db.user.name||'';if(x.to)addCustomPlace(x.to);"
);

a = a.replace(
  "$('#tripkind').onchange=()=>{",
  "if($('#addplacebtn')){$('#addplacebtn').onclick=()=>{let v=prompt('Ampidiro ny anaran’ny toerana / commune / distrika:');if(v&&v.trim()){addCustomPlace(v.trim());let dl=$('#mgplaceslist');if(dl)dl.innerHTML=getMgPlaces().map(p=>'<option value=\"'+esc(p)+'\"></option>').join('');if($('#toinput'))$('#toinput').value=v.trim();toast('Voaray ny toerana vaovao.')}}};$('#tripkind').onchange=()=>{"
);

a = a.replace(
  "let acts=r==='guichet'?'<button class=\"btn\" data-do=\"newtrip\">+ Mamorona dia</button><button class=\"btn secondary\" data-do=\"newparcel\">+ Mandray colis</button>'",
  "let acts=r==='guichet'?'<button class=\"btn\" data-do=\"newtrip\">+ Mamorona dia</button><button class=\"btn secondary\" data-do=\"newparcel\">+ Mandray colis</button><button class=\"btn outline\" data-do=\"pendingdrivers\">Chauffeur miandry</button>'"
);

a = a.replace(
  "if(a==='newtrip')newTrip();",
  "if(a==='newtrip')newTrip();if(a==='pendingdrivers')openPendingDrivers();"
);

fs.writeFileSync("app.js", a, "utf8");
console.log("OK: app.js");