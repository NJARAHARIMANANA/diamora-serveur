const fs = require("fs");

// Backup aloha raha mbola tsy nisy
if (!fs.existsSync("app.js.before-workflow.bak")) fs.copyFileSync("app.js", "app.js.before-workflow.bak");
if (!fs.existsSync("server.js.before-workflow.bak")) fs.copyFileSync("server.js", "server.js.before-workflow.bak");

let s = fs.readFileSync("server.js", "utf8");

// Avelao ny passenger hametraka booking pending ary ny guichet hankatoa / hanao versement
const workflowServerBlock = `
function isTripSettled(t){return !!(t && (t.versementDone || t.settled || t.status === 'completed'));}
`;

if (!s.includes("isTripSettled")) {
  s = s.replace("function ownTrip(", workflowServerBlock + "\nfunction ownTrip(");
}

// Manampy endpoint /api/trips/:id/versement ho an'ny guichetier
const versementRoute = `
if(req.method==='POST'&&p.match(/^\\/api\\/trips\\/[^/]+\\/versement$/)){
  let u=auth(req);if(!u)return send(res,401,{error:'Tsy tafiditra.'});
  if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany.'});
  let tripId=p.split('/')[3],db=load(),t=db.trips.find(x=>x.id===tripId);
  if(!t)return send(res,404,{error:'Tsy hita ny dia.'});
  if(!ownTrip(db,u,t))return send(res,403,{error:'Tsy anao ity dia ity.'});
  t.versementDone=true;t.versementAt=new Date().toISOString();t.status='completed';
  audit(db,u,'trip_versement_done',t.id);save(db);
  return send(res,200,{ok:true,trip:safeTrip(t,u)});
}
`;

if (!s.includes("/api/trips/") || !s.includes("/versement")) {
  s = s.replace("if(req.method==='POST'&&p==='/api/trips'){", versementRoute + "\nif(req.method==='POST'&&p==='/api/trips'){");
}

fs.writeFileSync("server.js", s, "utf8");

let a = fs.readFileSync("app.js", "utf8");

const workflowClientHelpers = `
function subMinutesTime(timeStr, mins){
  if(!timeStr||!String(timeStr).includes(':'))return timeStr||'';
  let parts=String(timeStr).split(':').map(Number);
  let total=(parts[0]||0)*60+(parts[1]||0)-(mins||20);
  while(total<0)total+=1440;
  total%=1440;
  let hh=String(Math.floor(total/60)).padStart(2,'0'),mm=String(total%60).padStart(2,'0');
  return hh+':'+mm;
}
function buildPassengerAutoMsg(t, b){
  let coopPlace=((db.user&&db.user.coop)||t.coop||'')+' '+(t.from||db.user&&db.user.workplace||'');
  let checkTime=subMinutesTime(t.time,20);
  return 'Faly miarahaba anao izahay eto amin’ny '+coopPlace.trim()+' aiza ianao izao fa @ '+checkTime+' no manao fanamarinana fa aza tara ianao manatena ny fahatongavanao ara-potoana izahay';
}
function isTripDone(t){
  return !!(t&&(t.versementDone||t.status==='completed'));
}
function activeTrips(){
  return (db.trips||[]).filter(t=>!isTripDone(t));
}
function historyTrips(){
  return (db.trips||[]).filter(t=>isTripDone(t));
}
function pushPassengerNotif(phoneVal, msg){
  let nph=normPhone(phoneVal);
  if(!nph||!msg)return;
  db.notifications=db.notifications||[];
  db.notifications.unshift({id:'N-'+Date.now()+'-'+Math.floor(Math.random()*999),phone:nph,message:msg,createdAt:new Date().toISOString(),read:false});
}
function myPassengerNotifications(){
  if(!db.user||db.user.role!=='passenger')return [];
  let nph=normPhone(db.user.phone);
  return (db.notifications||[]).filter(n=>normPhone(n.phone)===nph);
}
`;

if (!a.includes("buildPassengerAutoMsg")) {
  a = a.replace("function occupiedMap(", workflowClientHelpers + "\nfunction occupiedMap(");
}

// Manova occupiedMap mba hanavaka ny confirmed (tafiditra) sy pending (miandry fankatoavana)
const newOccupiedMap = `function occupiedMap(t){
  let map={};
  (t.bookings||[]).filter(b=>b.status==='confirmed'||b.status==='pending').forEach(b=>{
    (b.seat||[]).forEach(n=>{
      if(!map[n]||b.status==='confirmed')map[n]=b;
    });
  });
  return map;
}`;
a = a.replace(/function occupiedMap\(t\)\{[\s\S]*?return map\}/, newOccupiedMap);

// Manova seatCell mba hampiseho mazava raha tafiditra (confirmed) na miandry fankatoavana (pending)
const newSeatCell = `function seatCell(n,map,read,showNames){
  let b=map[n];
  let isMine=b&&db.user&&normPhone(b.phone)===normPhone(db.user.phone);
  if(b&&b.status==='confirmed'){
    let tag=isMine?' · Tafiditra':'';
    return '<button type="button" class="seat taken" '+(showNames?'data-occupied="'+n+'"':'')+(isMine?' data-occupied="'+n+'"':'')+'>'+n+'<small>'+esc((b.name||'Voamarina')+tag)+'</small></button>';
  }
  if(b&&b.status==='pending'){
    let tag=isMine?' · Miandry fankatoavana':'Miandry';
    return '<button type="button" class="seat pending" '+(showNames||isMine?'data-occupied="'+n+'"':'')+'>'+n+'<small>'+esc(tag)+'</small></button>';
  }
  return '<button type="button" class="seat free" '+(read?'':'data-seat="'+n+'"')+'>'+n+'</button>';
}`;
a = a.replace(/function seatCell\(n,map,read,showNames\)\{[\s\S]*?return '<button class="seat free"[\s\S]*?<\/button>'\}/, newSeatCell);

// Manampy style ho an'ny .seat.pending raha mbola tsy misy
if (!a.includes("seat.pending")) {
  a = a.replace("function seatgrid(", "if(typeof document!=='undefined'&&!document.getElementById('diamora-pending-style')){const st=document.createElement('style');st.id='diamora-pending-style';st.textContent='.seat.pending{background:#fef3c7;color:#92400e;border-color:#f59e0b}.seat.driver{background:#1f2937;color:#fff;border-color:#111827;cursor:not-allowed;font-weight:600;opacity:.92}';document.head.appendChild(st)}\nfunction seatgrid(");
}

// Manova bookingForm mba hisy:
// - Raha count > 1 dia mifidy seza eo amin'ny grille ary rehefa feno dia confirmation automatique
// - Fiche: Toerana hialana (Directe / Tapadalana), sarandalana azo ovaina raha Tapadalana, ary gestion de paiement (Mandoa izao / PA)
// - Raha passenger: status='pending' miandry fankatoavana avy amin'ny guichetier
const enhancedBookingForm = `function bookingForm(t,d){
  let seats=selecting.slice().sort((a,b)=>a-b);
  let neededCount=Math.max(1,seats.length);
  let isPassenger=db.user&&db.user.role==='passenger';
  let defaultFare=+t.fare||0;
  let content='<form id="bf">'+
    '<div class="notice">Seza voafidy: <b id="bfseats">'+seats.join(', ')+'</b> · <span id="bfcount">'+seats.length+'</span> seza</div>'+
    '<div class="formgrid" style="margin-top:12px">'+
      '<div class="field"><label>Isan’ny mpandeha / seza</label><input id="bfqty" name="qty" type="number" min="1" max="'+Math.max(1,t.seats)+'" value="'+neededCount+'"></div>'+
      '<div class="field"><label>Toerana hialana</label><select id="bfstoptype" name="stopType"><option value="directe">Directe</option><option value="tapadalana">Tapadalana</option></select></div>'+
      '<div class="field"><label>Sarandalana (Ar)</label><input id="bffare" name="unitFare" type="number" min="0" value="'+defaultFare+'" readonly></div>'+
      '<div class="field"><label>Fandoavam-bola</label><select id="bfpaymode" name="payMode"><option value="paid_now">Mandoa vola</option><option value="PA">PA (Mandoa rehefa tonga)</option></select></div>'+
      '<div class="field"><label>Vola voaloa (Ar)</label><input id="bfpaid" name="paid" type="number" min="0" value="'+(defaultFare*neededCount)+'"></div>'+
      '<div class="field"><label>Anarana</label><input name="name" value="'+esc(isPassenger?(db.user.name||''):'')+'" required></div>'+
      '<div class="field"><label>Fanampin’anarana</label><input name="surname"></div>'+
      '<div class="field"><label>Laharana finday</label><input name="phone" value="'+esc(isPassenger?(db.user.phone||''):'')+'" required></div>'+
      '<div class="field"><label>CIN (tsy voatery)</label><input name="cin"></div>'+
      '<div class="field"><label>Adiresy (tsy voatery)</label><input name="address"></div>'+
    '</div>'+
    '<div id="bfseatpicker" style="margin-top:12px;display:none"><div class="muted" style="margin-bottom:6px">Safidio ny seza ho an’ny mpandeha rehetra (rehefa feno dia voamarina ho azy):</div><div id="bfseatgrid"></div></div>'+
  '</form>';

  modal('Fiche mpandeha',content,'Hamafiso',async m=>{
    let f=new FormData($('#bf'));
    let name=(f.get('name')+' '+f.get('surname')).trim();
    let phoneValue=normPhone(f.get('phone'));
    if(!name)return toast('Ampidiro ny anaran’ny mpandeha.');
    if(!phoneValue)return toast('Ampidiro ny laharana finday.');
    let finalSeats=seats.slice();
    let targetQty=Math.max(1,+f.get('qty')||finalSeats.length||1);
    if(finalSeats.length!==targetQty){
      return toast('Safidio aloha ny seza '+targetQty+' ao amin’ny lisitry ny seza.');
    }
    let stopType=f.get('stopType')||'directe';
    let unitFare=Math.max(0,+f.get('unitFare')||0);
    let payMode=f.get('payMode')||'paid_now';
    let totalAmount=unitFare*finalSeats.length;
    let paidVal=payMode==='PA'?0:Math.max(0,+f.get('paid')||0);
    let statusVal=isPassenger?'pending':'confirmed';
    let bookingObj={
      id:'B-'+Date.now()+'-'+Math.floor(Math.random()*900+100),
      name,
      phone:phoneValue,
      seat:finalSeats,
      count:finalSeats.length,
      stopType,
      unitFare,
      totalAmount,
      payMode,
      paid:paidVal,
      cin:String(f.get('cin')||'').trim(),
      address:String(f.get('address')||'').trim(),
      bookedBy:(db.user&&db.user.role==='guichet')?db.user.name:'',
      status:statusVal,
      createdAt:new Date().toISOString()
    };
    t.bookings=t.bookings||[];
    t.bookings.push(bookingObj);
    save();
    if(m&&m.close)m.close();
    if(d&&d.close)d.close();
    render();
    if(isPassenger){
      toast('Nalefa ny fangatahana famandrihana. Miandry fankatoavana avy amin’ny guichetier ianao.');
    }else{
      toast('Voamarina ny famandrihana seza '+finalSeats.join(', ')+'.');
    }
  });

  const syncFormUI = ()=>{
    let stopType=$('#bfstoptype').value;
    let fareInput=$('#bffare');
    let payMode=$('#bfpaymode').value;
    let paidInput=$('#bfpaid');
    let qty=Math.max(1,+$('#bfqty').value||1);
    if(stopType==='tapadalana'){
      fareInput.readOnly=false;
    }else{
      fareInput.readOnly=true;
      fareInput.value=defaultFare;
    }
    let uFare=Math.max(0,+fareInput.value||0);
    if(payMode==='PA'){
      paidInput.value=0;
      paidInput.disabled=true;
    }else{
      paidInput.disabled=false;
      paidInput.value=uFare*qty;
    }
    $('#bfseats').textContent=seats.join(', ');
    $('#bfcount').textContent=seats.length;
  };

  const renderMultiSeatPicker = ()=>{
    let qty=Math.max(1,+$('#bfqty').value||1);
    let box=$('#bfseatpicker'), grid=$('#bfseatgrid');
    if(qty<=1){box.style.display='none';return;}
    box.style.display='block';
    let occ=occupiedMap(t);
    let cells=[];
    for(let n=1;n<=t.seats;n++){
      let taken=!!occ[n];
      let picked=seats.includes(n);
      cells.push('<button type="button" class="seat '+(taken?'taken':picked?'picked':'free')+'" '+(taken?'disabled':'')+' data-pickseat="'+n+'">'+n+'</button>');
    }
    grid.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">'+cells.join('')+'</div>';
    Array.from(grid.querySelectorAll('[data-pickseat]')).forEach(btn=>{
      btn.onclick=()=>{
        let n=+btn.dataset.pickseat;
        if(seats.includes(n))seats=seats.filter(x=>x!==n);
        else{
          if(seats.length>=qty)seats.shift();
          seats.push(n);
        }
        seats.sort((a,b)=>a-b);
        selecting=seats.slice();
        syncFormUI();
        renderMultiSeatPicker();
        if(seats.length===qty && qty>1){
          toast('Feno ny seza '+qty+' nosafidiana — tsindrio Hamafiso na manamarina ho azy.');
          let okBtn=$('#modalok');
          if(okBtn && !okBtn.disabled)okBtn.click();
        }
      };
    });
  };

  $('#bfstoptype').onchange=syncFormUI;
  $('#bffare').oninput=syncFormUI;
  $('#bfpaymode').onchange=syncFormUI;
  $('#bfqty').onchange=()=>{
    let q=Math.max(1,+$('#bfqty').value||1);
    if(seats.length>q)seats=seats.slice(0,q);
    selecting=seats.slice();
    syncFormUI();
    renderMultiSeatPicker();
  };
  syncFormUI();
  renderMultiSeatPicker();
}`;

a = a.replace(/function bookingForm\(t,d\)\{[\s\S]*?\nfunction occupiedMap/, enhancedBookingForm + "\n\nfunction occupiedMap");

// Rehefa tsindriana ny seza misy mpandeha (data-occupied):
// Aseho ny mombamomba azy rehetra + bokotra Appel + Message + Message automatique + Hankatoa (raha pending & guichet)
const occupiedHandlerSnippet = `
Array.from(document.querySelectorAll('[data-occupied]')).forEach(btn=>{
  btn.onclick=()=>{
    let n=+btn.dataset.occupied;
    let b=(t.bookings||[]).find(x=>(x.seat||[]).includes(n));
    if(!b)return;
    let autoMsg=buildPassengerAutoMsg(t,b);
    let cleanPhone=String(b.phone||'').replace(/[^0-9+]/g,'');
    let payLabel=b.payMode==='PA'?'PA (Mandoa rehefa tonga)':'Voaloa: '+cash(b.paid||0);
    let stopLabel=(b.stopType==='tapadalana'?'Tapadalana':'Directe')+' · Sarandalana: '+cash(b.unitFare||t.fare||0);
    let statusLabel=b.status==='confirmed'?'Efa tafiditra / Voamarina':'Miandry fankatoavana';
    let approveBtn=(r==='guichet'&&b.status==='pending')?'<button type="button" class="btn small" id="btnApproveBooking">Hankatoa fidirana</button>':'';
    let bodyHtml='<div class="card" style="padding:12px">'+
      '<div><b>'+esc(b.name||'Mpandeha')+'</b> · Seza <b>'+(b.seat||[]).join(', ')+'</b></div>'+
      '<div class="muted" style="margin-top:4px">Finday: <b>'+esc(b.phone||'')+'</b> · Sata: <b>'+esc(statusLabel)+'</b></div>'+
      '<div class="muted" style="margin-top:4px">'+esc(stopLabel)+' · '+esc(payLabel)+'</div>'+
      (b.cin?'<div class="muted" style="margin-top:4px">CIN: '+esc(b.cin)+'</div>':'')+
      (b.address?'<div class="muted" style="margin-top:4px">Adiresy: '+esc(b.address)+'</div>':'')+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'+
        '<a class="btn small" href="tel:'+esc(cleanPhone)+'">Antsoy (Appel)</a>'+
        '<a class="btn small secondary" href="sms:'+esc(cleanPhone)+'?body='+encodeURIComponent(autoMsg)+'">Alefaso Message</a>'+
        '<button type="button" class="btn small outline" id="btnCopyAutoMsg">Adikao Message Auto</button>'+
        approveBtn+
      '</div>'+
      '<div class="notice" style="margin-top:10px"><b>Message automatique:</b><br><span id="autoMsgText">'+esc(autoMsg)+'</span></div>'+
    '</div>';
    modal('Mombamomba ny mpandeha',bodyHtml,'Hiverina',m=>m.close());
    if($('#btnCopyAutoMsg')){$('#btnCopyAutoMsg').onclick=()=>{navigator.clipboard?.writeText(autoMsg).catch(()=>{});toast('Nadika ny message automatique.')}}
    if($('#btnApproveBooking')){$('#btnApproveBooking').onclick=async()=>{
      b.status='confirmed';
      pushPassengerNotif(b.phone,'Tafiditra sy voamarina ny famandrihanao (Seza '+(b.seat||[]).join(', ')+') ho an’ny dia '+t.from+' → '+t.to+'.');
      save();
      $('#modal').close();
      render();
      openTrip(t.id);
      toast('Efa tafiditra ny mpandeha ary lasa ny notification.');
    }}
  };
});
`;

if (!a.includes("buildPassengerAutoMsg(t,b)")) {
  a = a.replace("$$('[data-seat]').forEach(", occupiedHandlerSnippet + "\n$$('[data-seat]').forEach(");
}

// Rehefa tsindriana ny seza malalaka (.seat.free) dia manokatra bookingForm avy hatrany (na mpandeha na guichetier)
const freeSeatSnippet = `
Array.from(document.querySelectorAll('.seat.free[data-seat]')).forEach(btn=>{
  btn.onclick=()=>{
    let n=+btn.dataset.seat;
    if(!selecting.includes(n))selecting.push(n);
    selecting.sort((x,y)=>x-y);
    bookingForm(t,d);
  };
});
`;
if (!a.includes(".seat.free[data-seat]")) {
  a = a.replace("$$('[data-seat]').forEach(", freeSeatSnippet + "\n$$('[data-seat]').forEach(");
}

// Ampiana bokotra "Vita ny versement" ho an'ny guichetier ao amin'ny openTrip + Historique
const versementBtnCode = `
let versementBtn=(r==='guichet'&&!isTripDone(t))?'<button type="button" class="btn small secondary" id="btnVersement">Vita ny versement</button>':'';
`;
if (!a.includes("btnVersement")) {
  a = a.replace("let sum=totals(t),", versementBtnCode + "\nlet sum=totals(t),");
}

// Manisy notification eo amin'ny home() ho an'ny mpandeha rehefa tafiditra
const notifBannerCode = `
let pNotifs=(r==='passenger')?myPassengerNotifications():[];
let notifHtml=pNotifs.length?'<div class="notice" style="margin-bottom:12px"><b>Notification:</b> '+pNotifs.slice(0,3).map(n=>esc(n.message)).join(' · ')+'</div>':'';
`;
if (!a.includes("myPassengerNotifications()")) {
  a = a.replace("let ts=mineTrips();", notifBannerCode + "\nlet ts=activeTrips().filter(x=>mineTrips().some(m=>m.id===x.id));");
}

fs.writeFileSync("app.js", a, "utf8");
console.log("OK: app.js updated.");
