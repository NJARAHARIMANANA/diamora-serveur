/* SAFE_FOREACH_PATCH */
(function () {
  const origForEach = Array.prototype.forEach;
  if (!NodeList.prototype.forEach) {
    NodeList.prototype.forEach = origForEach;
  }
  const origQueryAll = Document.prototype.querySelectorAll;
  Document.prototype.querySelectorAll = function (sel) {
    try { return origQueryAll.call(this, sel); } catch (_) { return []; }
  };
  const origElQueryAll = Element.prototype.querySelectorAll;
  Element.prototype.querySelectorAll = function (sel) {
    try { return origElQueryAll.call(this, sel); } catch (_) { return []; }
  };
})();


/* DIAMORA_WORKFLOW_HELPERS */
function computeCheckTime20MinBefore(tripTimeStr) {
  if (!tripTimeStr || !/^\d{1,2}:\d{2}$/.test(String(tripTimeStr).trim())) {
    return "20 min alohan'ny ora fandehanana";
  }
  const [hh, mm] = String(tripTimeStr).trim().split(":").map(Number);
  let totalMins = hh * 60 + mm - 20;
  if (totalMins < 0) totalMins += 24 * 60;
  const outH = String(Math.floor(totalMins / 60) % 24).padStart(2, "0");
  const outM = String(totalMins % 60).padStart(2, "0");
  return outH + "h" + outM;
}

function buildAutoCheckMessage(trip, passengerName) {
  const coopPlace = [trip && trip.coop, trip && trip.from].filter(Boolean).join(" - ") || "Koperativa";
  const checkAt = computeCheckTime20MinBefore(trip && trip.time);
  const who = passengerName ? " " + passengerName : "";
  return "Faly miarahaba anao" + who + " izahay eto amin'ny " + coopPlace + " aiza ianao izao fa @ " + checkAt + " no manao fanamarinana fa aza tara ianao manatena ny fahatongavanao ara-potoana izahay";
}

﻿const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), KEY='diamora-app-v1', DRAFT_KEY='diamora-drafts-v1';
function seed(){let d=new Date();let tomorrow=new Date(Date.now()+86400000);return {user:null,accounts:[],trips:[{id:'D-104',from:'Antananarivo',to:'Antsirabe',date:d.toISOString().slice(0,10),time:'08:30',call:'07:00',vehicle:'1234 TAA',driver:'Jean R.',seats:22,perBench:4,fare:25000,share:10,bookings:[{name:'Miora',phone:'034 12 345 67',seat:[3,4],count:2,paid:25000,status:'confirmed'},{name:'Hery',phone:'032 44 555 10',seat:[8],count:1,paid:10000,status:'confirmed'},{name:'Fara',phone:'033 45 600 11',seat:[12],count:1,paid:25000,status:'confirmed'}]},{id:'D-105',from:'Antananarivo',to:'Fianarantsoa',date:tomorrow.toISOString().slice(0,10),time:'16:00',call:'14:30',vehicle:'4567 TBB',driver:'Lalao M.',seats:22,fare:45000,share:0,bookings:[]},{id:'D-106',from:'Antananarivo',to:'Moramanga',date:d.toISOString().slice(0,10),time:'11:00',call:'10:00',vehicle:'7890 TCC',driver:'Haja N.',kind:'parcel',seats:0,fare:0,share:0,bookings:[]}],parcels:[{id:'C-28741',item:'Boaty fanafody',weight:'2 kg',from:'Soa R.',phone:'034 00 000 01',to:'Mamy R.',place:'Antsirabe',trip:'D-104',price:8000,paid:8000,status:'Eny an-dalana',updated:new Date().toISOString(),updatedBy:'Soa R.'},{id:'C-44198',item:'Boaty legioma',weight:'5 kg',from:'Tovo R.',phone:'034 77 123 00',to:'Koto R.',place:'Moramanga',trip:'D-106',price:12000,paid:5000,status:'Napetraka tao anaty fiara',updated:new Date().toISOString(),updatedBy:'Soa R.'}],licenses:{status:'Andrana maimaim-poana',days:90}}}
function emptyRemoteDb(){return {user:null,accounts:[],trips:[],parcels:[],settings:null,licenses:{status:'Andrana maimaim-poana',days:90}}}
let db;try{db=JSON.parse(localStorage.getItem(KEY))||seed()}catch{db=seed()}let page='home',qfrom='',qto='',tripFilter='all',offline=!navigator.onLine;
function save(){localStorage.setItem(KEY,JSON.stringify(db))}
function getDrafts(){try{return JSON.parse(localStorage.getItem(DRAFT_KEY))||[]}catch{return []}}
function setDrafts(list){localStorage.setItem(DRAFT_KEY,JSON.stringify(list.slice(0,25)))}
function saveDraft(kind,payload,label){let list=getDrafts();list.unshift({id:'DR-'+Date.now(),kind,label,payload,savedAt:new Date().toISOString()});setDrafts(list)}
function draftCount(){return getDrafts().length}
const DIAMORA_REMOTE_URL = "https://diamora-serveur.onrender.com";
async function apiReq(url,method='GET',data){
  const isRel = typeof url === "string" && url.startsWith("/");
  const targetUrl = isRel && (location.protocol === "capacitor:" || location.hostname === "localhost" || location.hostname === "127.0.0.1" || !location.hostname.includes("onrender.com"))
    ? DIAMORA_REMOTE_URL + url
    : url;
  const credMode = (typeof targetUrl === "string" && targetUrl.startsWith("http")) ? "include" : "same-origin";try{let r=await fetch(targetUrl,{method,credentials:credMode,headers:data?{'Content-Type':'application/json'}:undefined,body:data?JSON.stringify(data):undefined});let x=await r.json().catch(()=>({error:'Tsy nahazo valiny avy amin’ny server.'}));offline=false;if(!r.ok)throw new Error(x.error||'Nisy olana tamin’ny fifandraisana.');return x}catch(e){if(!navigator.onLine||e.name==='TypeError')offline=true;throw e}}
async function syncRemote(){if(!db.user||!db.user.remote)return;let [t,p,c,m]=await Promise.all([apiReq('/api/trips'),apiReq('/api/parcels'),apiReq('/api/public-config'),apiReq('/api/me')]);db.trips=t.trips||[];db.parcels=p.parcels||[];db.settings=c;db.user={...m.user,remote:true};save()}
async function enterRemote(result){db.user={...result.user,remote:true};await syncRemote();save();page='home';render()}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function normPhone(n){return String(n||'').replace(/\D/g,'')}
function cash(n){return new Intl.NumberFormat('fr-FR').format(+n||0)+' Ar'}
function dstr(d){return new Date(d+'T00:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'})}
function role(r){return ({guichet:'Guichetier',driver:'Chauffeur taxi-brousse',parcelDriver:'Chauffeur colis',passenger:'Mpandeha'})[r]||r}
function demo(r){db=seed();db.user={name:r==='guichet'?'Soa R.':r==='driver'?'Jean R.':r==='parcelDriver'?'Haja N.':'Miora R.',phone:r==='passenger'?'034 00 000 01':'034 00 000 00',role:r,coop:'Koperativa Demo',vehicle:r==='driver'?'1234 TAA':r==='parcelDriver'?'7890 TCC':''};save();page='home';render()}
function menu(){let m=db.user.role==='guichet'?[['home','âŒ‚','Fandraisana'],['trips','â‡„','Dia sy seza'],['parcels','â–£','Colis'],['finance','â—ˆ','Tatitra vola'],['license','â—‡','Licence']]:db.user.role==='passenger'?[['home','âŒ‚','Fandraisana'],['search','âŒ•','Hijery dia'],['track','â—‰','Colis-ko'],['license','â—‡','Kaonty']]:[['home','âŒ‚','Fandraisana'],['trips','â‡„','Dia'],['parcels','â–£','Colis'],['license','â—‡','Kaonty']];return m}
function offlineBar(){let dc=draftCount();if(!offline&&!dc)return '';let actions=dc?' <button class="btn small secondary" style="margin-left:8px" data-do="drafts">Hijery drafitra ('+dc+')</button>':'';return '<div class="notice" style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px"><span>'+(offline?'<b>Tsy misy internet amin’izao.</b> Tehirizina ho drafitra ny asa raha tsy tafita. ':'')+(dc?'Misy <b>'+dc+'</b> drafitra miandry fandefasana.':'')+'</span>'+actions+'</div>'}
function header(){return '<header class="topbar"><div class="brand"><div class="brandmark">D</div>DiaMora</div><div class="profile"><div class="avatar">'+esc(db.user.name[0])+'</div><span>'+esc(db.user.name)+' · '+role(db.user.role)+'</span><button class="btn small secondary" data-do="logout">Hivoaka</button></div></header>'}
function nav(){let buttons=menu().map(x=>'<button class="navbtn '+(page===x[0]?'active':'')+'" data-page="'+x[0]+'"><span class="ico">'+x[1]+'</span>'+x[2]+'</button>').join('');return '<aside><div class="navlabel">MENU</div>'+buttons+'<div class="navlabel" style="margin-top:22px">KAONTY</div><button class="navbtn '+(page==='profile'?'active':'')+'" data-page="profile"><span class="ico">â—Ž</span>Mombamomba</button><button class="navbtn" data-do="logout"><span class="ico">â†ª</span>Hivoaka</button></aside>'}
function mobileNav(){return '<nav class="mobile-nav">'+menu().map(x=>'<button class="navbtn '+(page===x[0]?'active':'')+'" data-page="'+x[0]+'"><span class="ico">'+x[1]+'</span>'+x[2]+'</button>').join('')+'<button class="navbtn '+(page==='profile'?'active':'')+'" data-page="profile"><span class="ico">â—Ž</span>Kaonty</button></nav>'}
function title(k){let m={home:['FAMINTINANA','Manao ahoana, '+db.user.name.split(' ')[0]+' 👋','Ity ny topimaso momba ny asa sy ny fitaterana.'],trips:['FITATERANA','Dia sy seza','Tantano ny dia, ny mpandeha ary ny seza mbola malalaka.'],parcels:['FANARAHANA','Colis','Jereo ny satan’ny entana sy ny saram-pandefasana.'],finance:['FITANTANAM-BOLA','Tatitra vola','Famintinana ny sarandalana, vola voaray, vola sisa ary anjara guichetier.'],search:['FIKAROHANA','Mitadiava dia','Jereo ny dia sy ny seza malalaka. Antsoy ny guichetier raha hamandrika.'],track:['COLIS','Colis-ko','Araho amin’ny findainao ny satan’ny entana nalefanao.'],license:['KAONTY','Licence sy abonnement','Jereo ny satan’ny kaontinao.'],profile:['KAONTY','Mombamomba','Jereo ny mombamomba sy ny fiarovana ny kaontinao.']};return m[k]}
function mineTrips(){let match=t=>(!db.user.vehicle||t.vehicle===db.user.vehicle)&&(!t.driver||t.driver===db.user.name);if(db.user.role==='driver')return db.trips.filter(t=>match(t)&&t.kind!=='parcel');if(db.user.role==='parcelDriver')return db.trips.filter(t=>match(t)&&t.kind==='parcel');return db.trips}
function stat(l,n,f){return '<div class="card"><div class="statlabel">'+l+'</div><div class="statnum">'+n+'</div><div class="statfoot">'+f+'</div></div>'}
function free(t){return t.seats-t.bookings.filter(b=>b.status==='confirmed').reduce((a,b)=>a+b.count,0)}
function triprow(t,manage){let isParcel=t.kind==='parcel';return '<div class="trip"><div><div class="route">'+esc(t.from)+' → '+esc(t.to)+'</div><div class="muted">'+dstr(t.date)+' · '+esc(t.time)+' · '+esc(t.vehicle)+'</div></div><div><span class="badge">'+(isParcel?'Dia fitaterana colis':free(t)+' / '+t.seats+' seza malalaka')+'</span></div><div><b>'+(isParcel?'Colis':cash(t.fare))+'</b><div class="muted">'+(isParcel?'Dia sy lisitry ny entana':'/ olona · '+t.bookings.filter(b=>b.status==='confirmed').length+' voamarina')+'</div></div><button class="btn small '+(manage?'':'secondary')+'" data-trip="'+t.id+'">'+(isParcel?'Colis / Lisitra':manage?'Seza / Lisitra':'Hijery')+'</button></div>'}
function reservationCount(phone){if(db.user&&db.user.remote&&normPhone(db.user.phone)===normPhone(phone))return +db.user.reservations45d||0;return db.trips.flatMap(t=>t.bookings).filter(b=>b.status==='confirmed'&&normPhone(b.phone)===normPhone(phone)&&Date.now()-Date.parse(b.createdAt||new Date().toISOString())<=45*86400000).length}
function dashStats(){let r=db.user.role,bs=db.trips.flatMap(t=>t.bookings).filter(b=>b.status==='confirmed');if(r==='passenger')return stat('Dia hita',db.trips.filter(t=>t.kind!=='parcel').length,'Antsoy ny guichetier')+stat('Réservation 45 andro',reservationCount(db.user.phone),'Voamarina amin’ny kaontinao')+stat('Colis arahina',parcelRows().length,'Satan’ny fitaterana');if(r==='guichet')return stat('Dia',db.trips.length,'Fiara sy ora iaingana')+stat('Seza voamarina',bs.reduce((a,b)=>a+b.count,0),'Amin’ny dia rehetra')+stat('Vola voaray',cash(bs.reduce((a,b)=>a+(+b.paid||0),0)),'Vola voarakitra');return stat('Dia manaraka',mineTrips().length,'Mifandray amin’ny anaranao sy fiaranao')+stat('Mpandeha',mineTrips().reduce((a,t)=>a+(t.bookings||[]).filter(b=>b.status==='confirmed').reduce((s,b)=>s+(+b.count||1),0),0),'Voamarina')+stat('Colis',db.parcels.filter(p=>!db.user.vehicle||p.vehicle===db.user.vehicle).length,'Satan’ny entana')}
function home(){let r=db.user.role,ts=mineTrips();let acts=r==='guichet'?'<button class="btn" data-do="newtrip">+ Mamorona dia</button><button class="btn secondary" data-do="newparcel">+ Mandray colis</button><button class="btn outline" data-do="pendingdrivers">Chauffeur miandry</button>':r==='passenger'?'<button class="btn" data-page="search">âŒ• Mitadiava dia</button><button class="btn secondary" data-page="track">â—‰ Araho colis</button>':'';return offlineBar()+'<div class="row"><div><div class="eyebrow">'+title('home')[0]+'</div><h1 class="heading">'+title('home')[1]+'</h1><p class="sub">'+title('home')[2]+'</p></div><div class="toolbar">'+acts+'</div></div><div class="grid stats">'+dashStats()+'</div><div class="card"><div class="row"><h2 class="sectiontitle">'+(r==='passenger'?'Dia azo jerena':'Dia manaraka')+'</h2><button class="btn small secondary" data-page="'+(r==='passenger'?'search':'trips')+'">Hijery rehetra →</button></div><div class="triplist">'+(ts.slice(0,3).map(t=>triprow(t,r!=='passenger')).join('')||'<div class="empty">Tsy mbola misy dia.</div>')+'</div></div>'+(r==='guichet'?'<div class="notice">Ny guichetier no mampiditra sy manamarina réservation rehefa avy niantso ny mpandeha.</div>':'')}
function tripsPage(){let r=db.user.role,today=new Date().toISOString().slice(0,10),base=r==='passenger'?db.trips:mineTrips(),list=tripFilter==='today'?base.filter(t=>t.date===today):base;let filters='<div class="toolbar" style="margin-bottom:12px"><button class="btn small '+(tripFilter==='all'?'':'secondary')+'" data-tfilter="all">Rehetra ('+base.length+')</button><button class="btn small '+(tripFilter==='today'?'':'secondary')+'" data-tfilter="today">Androany ('+base.filter(t=>t.date===today).length+')</button></div>';return offlineBar()+'<div class="row"><div><div class="eyebrow">'+title('trips')[0]+'</div><h1 class="heading">'+title('trips')[1]+'</h1><p class="sub">'+title('trips')[2]+'</p></div>'+(r==='guichet'?'<button class="btn" data-do="newtrip">+ Mamorona dia</button>':'')+'</div>'+filters+'<div class="card"><div class="triplist">'+(list.map(t=>triprow(t,r!=='passenger')).join('')||'<div class="empty">Tsy misy dia.</div>')+'</div></div>'}
function parcelRows(){let ps=db.parcels,r=db.user.role;if(r==='passenger')ps=ps.filter(p=>p.phone===db.user.phone||p.senderPhone===db.user.phone);if(r==='parcelDriver')ps=ps.filter(p=>db.trips.some(t=>t.id===p.trip&&t.vehicle===db.user.vehicle));return ps}
function parcelsPage(){let r=db.user.role;return offlineBar()+'<div class="row"><div><div class="eyebrow">'+title('parcels')[0]+'</div><h1 class="heading">'+title('parcels')[1]+'</h1><p class="sub">'+title('parcels')[2]+'</p></div>'+(r==='guichet'?'<button class="btn" data-do="newparcel">+ Mandray colis</button>':'')+'</div><div class="card">'+(parcelRows().map(p=>'<div class="parcel"><div><div class="row" style="justify-content:flex-start"><b>'+esc(p.item)+'</b><span class="badge '+(p.paid<p.price?'wait':'')+'">'+esc(p.status)+'</span></div><div class="muted">'+esc(p.id)+' · '+esc(p.from)+' → '+esc(p.place)+' · '+esc(p.weight)+'</div><div class="muted">Mpandray: '+esc(p.to)+' · <b>'+(p.paid<p.price?'Mbola tsy voaloa':'Voaloa')+'</b> · '+cash(p.price)+(p.updatedBy?' · Nohavaozin’i '+esc(p.updatedBy):'')+'</div></div><button class="btn small secondary" data-parcel="'+p.id+'">Antsipiriany</button></div>').join('')||'<div class="empty">Tsy mbola misy colis aseho.</div>')+'</div>'}
function financePage(){if(db.user.role!=='guichet')return home();let taxiTrips=db.trips.filter(t=>t.kind!=='parcel'),tripRows=taxiTrips.map(t=>({t,sum:totals(t)})),totFare=tripRows.reduce((a,x)=>a+x.sum.fare,0),totPaid=tripRows.reduce((a,x)=>a+x.sum.paid,0),totDue=tripRows.reduce((a,x)=>a+x.sum.due,0),totShare=tripRows.reduce((a,x)=>a+x.sum.share,0),parcelPrice=db.parcels.reduce((a,p)=>a+(+p.price||0),0),parcelPaid=db.parcels.reduce((a,p)=>a+(+p.paid||0),0);return offlineBar()+'<div class="eyebrow">'+title('finance')[0]+'</div><h1 class="heading">'+title('finance')[1]+'</h1><p class="sub">'+title('finance')[2]+'</p><div class="grid stats">'+stat('Sarandalana dia',cash(totFare),'Voaray: '+cash(totPaid))+stat('Vola mbola aloa (Dia)',cash(totDue),'Anjara guichetier: '+cash(totShare))+stat('Colis voaray vola',cash(parcelPaid),'Totalin’ny sarany: '+cash(parcelPrice))+'</div><div class="card"><h2 class="sectiontitle">Vola isaky ny dia taxi-brousse</h2><div class="triplist">'+(tripRows.map(x=>'<div class="trip"><div><div class="route">'+esc(x.t.from)+' → '+esc(x.t.to)+'</div><div class="muted">'+dstr(x.t.date)+' · '+esc(x.t.vehicle)+' · '+esc(x.t.driver)+'</div></div><div><div class="muted">Sarandalana: <b>'+cash(x.sum.fare)+'</b></div><div class="muted">Voaray: <b>'+cash(x.sum.paid)+'</b></div></div><div><div class="muted">Sisa: <b>'+cash(x.sum.due)+'</b></div><div class="muted">Anjara ('+(+x.t.share||0)+'%): <b>'+cash(x.sum.share)+'</b></div></div><button class="btn small secondary" data-trip="'+x.t.id+'">Hijery</button></div>').join('')||'<div class="empty">Tsy mbola misy dia.</div>')+'</div></div>'}
function searchPage(){let cfg=db.settings||{},list=db.trips.filter(t=>t.kind!=='parcel'&&(!qfrom||t.from.toLowerCase().includes(qfrom.toLowerCase()))&&(!qto||t.to.toLowerCase().includes(qto.toLowerCase())));let callGuichet=cfg.supportPhone?'<p><a class="btn" href="tel:+'+esc(cfg.supportPhone)+'">Antsoy ny guichetier</a></p>':'';return offlineBar()+'<div class="eyebrow">'+title('search')[0]+'</div><h1 class="heading">'+title('search')[1]+'</h1><p class="sub">'+title('search')[2]+'</p><div class="card search"><div class="field"><label>Fiaingana</label><input id="qfrom" value="'+esc(qfrom)+'" placeholder="Antananarivo"></div><div class="field"><label>Toerana haleha</label><input id="qto" value="'+esc(qto)+'" placeholder="Antsirabe"></div><button class="btn" data-do="search">Tadiavo</button></div><div class="card" style="margin-top:14px"><div class="triplist">'+(list.map(t=>triprow(t,false)).join('')||'<div class="empty">Tsy nahita dia.</div>')+'</div></div><div class="notice">Ny fijerena seza dia tsy mamandrika azy. Antsoy ny guichetier; izy no mampiditra sy manamafy réservation.</div>'+callGuichet}
function licenseExpired(){if(!db.user||!db.user.remote||db.user.role==='passenger')return false;let sub=Date.parse(db.user.subUntil||'');if(sub>Date.now())return false;let trial=Date.parse(db.user.trialUntil||'');return !trial||trial<=Date.now()}
function licensePage(){let passenger=db.user.role==='passenger',count=db.user.remote?(+db.user.reservations45d||0):reservationCount(db.user.phone),days=db.user.remote?Math.max(0,Math.ceil((Date.parse(db.user.trialUntil||0)-Date.now())/86400000)):db.licenses.days,active=db.user.subUntil&&Date.parse(db.user.subUntil)>Date.now(),status=active?'Abonnement manankery':passenger?(count>=6?'Mila abonnement':'Maimaim-poana'):licenseExpired()?'Lany ny licence':'Andrana maimaim-poana',cfg=db.settings||{},payment=cfg.account?'<div class="notice">Fandoavana amin’ny '+esc(cfg.operator||'Mobile Money')+': <b>'+esc(cfg.account)+'</b>'+(cfg.price?' · '+cash(cfg.price)+'/volana':'')+'</div>':'<div class="notice">Tsy mbola napetraka eto ny kaonty Mobile Money sy ny sarany ofisialy. Aza mandefa vola amin’ny kaonty tsy voamarina.</div>',contact=cfg.supportPhone?'<p><a class="btn small secondary" href="https://wa.me/'+esc(cfg.supportPhone)+'">WhatsApp ny mpitantana</a></p>':'';return offlineBar()+'<div class="eyebrow">'+title('license')[0]+'</div><h1 class="heading">'+title('license')[1]+'</h1><p class="sub">'+title('license')[2]+'</p><div class="card" style="max-width:700px"><div class="row"><div><div class="statlabel">Satan’ny kaonty</div><h3>'+status+'</h3></div><span class="badge">'+(passenger?count+' / 6 réservation · 45 andro':active?'Manankery hatramin’ny '+new Date(db.user.subUntil).toLocaleDateString('fr-FR'):days+' andro sisa')+'</span></div><div class="notice">Guichetier sy chauffeur: maimaim-poana mandritra ny 90 andro aorian’ny fankatoavana, avy eo licence. Mpandeha: maimaim-poana; rehefa mihoatra ny 6 réservation voamarina tao anatin’ny 45 andro dia mila abonnement isam-bolana.</div><h3 class="sectiontitle" style="margin-top:22px">Fandoavana licence</h3><p class="muted">Aloavy amin’ny Mobile Money ny sarany araka ny toromarika ofisialy. Ampidiro ny vola sy ny référence avy amin’ny porofo; hohamarinin’ny mpitantana alohan’ny hampandehanana ny licence.</p>'+payment+'<p><button class="btn secondary" data-do="license">Mandefa fangatahana licence</button></p>'+contact+'<p class="muted">Tsy tafiditra ny fandoavana mandeha ho azy. Ny fangatahana dia tsy manokatra licence raha tsy voamarina.</p></div>'}
function profilePage(){let passBox=db.user.remote?'<div class="card" style="max-width:600px;margin-top:16px"><h2 class="sectiontitle">Hanova mot de passe</h2><form id="passform" style="margin-top:12px"><div class="formgrid"><div class="field"><label>Mot de passe ankehitriny</label><input name="currentPass" type="password" required></div><div class="field"><label>Mot de passe vaovao (8 farafahakeliny)</label><input name="newPass" type="password" minlength="8" required></div></div><button class="btn secondary" type="button" data-do="pass-save">Hanova mot de passe</button></form></div>':'';return offlineBar()+'<div class="eyebrow">KAONTY</div><h1 class="heading">Mombamomba</h1><p class="sub">Mifamatotra amin’ny laharana finday tokana ny kaontinao.</p><div class="card" style="max-width:600px"><form id="profileform"><div class="formgrid"><div class="field"><label>Anarana sy fanampin’anarana</label><input name="name" value="'+esc(db.user.name)+'" required></div><div class="field"><label>Laharana finday</label><input disabled value="'+esc(db.user.phone)+'"></div><div class="field"><label>Anjara asa</label><input disabled value="'+role(db.user.role)+'"></div><div class="field"><label>Koperativa</label><input disabled value="'+esc(db.user.coop||'')+'"></div><div class="field"><label>Laharana fiara</label><input disabled value="'+esc(db.user.vehicle||'—')+'"></div>'+(db.user.remote?'<div class="field"><label>Mot de passe ankehitriny</label><input name="currentPass" type="password" required></div>':'')+'</div><button class="btn" type="button" data-do="profile-save">Tehirizo ny anarana</button></form><div class="notice">Tsy mamorona kaonty vaovao ny fanovana anarana. Mbola mila fanamarinana SMS ny fanovana laharana finday; tsy mandeha izany raha mbola tsy mifandray ny SMS provider.</div></div>'+passBox}
function body(){if(page==='home')return home();if(page==='trips')return tripsPage();if(page==='parcels'||page==='track')return parcelsPage();if(page==='finance')return financePage();if(page==='search')return searchPage();if(page==='license')return licensePage();return profilePage()}
function login(){return '<main class="loginbg"><div class="loginbox"><div class="brand"><div class="brandmark">D</div>DiaMora</div><h1>Fitaterana milamina.</h1><p>Midira amin’ny laharan-telefaona sy mot de passe. Ity dia dika andrana.</p>'+(offline?'<div class="notice">Tsy misy internet amin’izao. Azonao ampiasaina ny kaonty demo etsy ambany.</div>':'')+'<div class="field"><label>Laharana finday</label><input id="phone" inputmode="tel" placeholder="034 00 000 00"></div><div class="field"><label>Mot de passe</label><input id="password" type="password" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"></div><button class="btn" style="width:100%" data-do="login">Hiditra</button><div class="row" style="margin-top:12px"><button class="btn small secondary" data-do="register">Mamorona kaonty</button><button class="btn small outline" data-do="forgot">Adino ny mot de passe?</button></div><div class="divider">ANDRAMO NY KAONTY DEMO</div><div class="demogrid">'+[['guichet','Guichetier'],['driver','Chauffeur taxi-brousse'],['parcelDriver','Chauffeur colis'],['passenger','Mpandeha']].map(x=>'<button class="btn secondary" data-demo="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><p class="muted">Angona tehirizina eto amin’ity fitaovana ity ihany.</p></div></main>'}
function render(){let root=$('#app');if(!db.user){root.innerHTML=login()}else{if(licenseExpired()&&page!=='license')page='license';root.innerHTML='<div class="shell">'+header()+'<div class="layout">'+nav()+'<main class="main">'+body()+'</main></div>'+mobileNav()+'</div>'}bind()}
function bind(){ $$('[data-page]').forEach(b=>b.onclick=()=>{page=b.dataset.page;render()});$$('[data-tfilter]').forEach(b=>b.onclick=()=>{tripFilter=b.dataset.tfilter;render()});$$('[data-demo]').forEach(b=>b.onclick=()=>demo(b.dataset.demo));$$('[data-do]').forEach(b=>b.onclick=()=>action(b.dataset.do));$$('[data-trip]').forEach(b=>b.onclick=()=>openTrip(b.dataset.trip));$$('[data-parcel]').forEach(b=>b.onclick=()=>openParcel(b.dataset.parcel));let f=$('#qfrom'),t=$('#qto');if(f)f.oninput=()=>qfrom=f.value;if(t)t.oninput=()=>qto=t.value}
let toastTimer;function toast(s){let n=document.createElement('div');n.className='toast';n.textContent=s;document.body.append(n);clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.remove(),2800)}
function openDrafts(){let list=getDrafts(),rows=list.map((d,i)=>'<div class="parcel"><div><b>'+esc(d.label||d.kind)+'</b><div class="muted">'+new Date(d.savedAt).toLocaleString('fr-FR')+'</div></div><button class="btn small outline" data-deldraft="'+i+'">Fafao</button></div>').join('');modal('Drafitra voatahiry',rows||'<div class="empty">Tsy misy drafitra.</div>',list.length?'Alefa avokoa':'Akatona',async m=>{if(!list.length){m.close();return}let rem=[],sent=0;for(let d of list){try{if(d.kind==='trip')await apiReq('/api/trips','POST',d.payload);else if(d.kind==='parcel')await apiReq('/api/parcels','POST',d.payload);else if(d.kind==='booking')await apiReq('/api/trips/'+encodeURIComponent(d.payload.tripId)+'/bookings','POST',d.payload);else if(d.kind==='license-request')await apiReq('/api/license-requests','POST',d.payload);sent++}catch(e){rem.push(d)}}setDrafts(rem);if(db.user&&db.user.remote&&sent)await syncRemote().catch(()=>{});m.close();render();toast(sent+' drafitra nalefa'+(rem.length?', '+rem.length+' mbola miandry.':'.'))});$$('[data-deldraft]').forEach(b=>b.onclick=()=>{let cur=getDrafts();cur.splice(+b.dataset.deldraft,1);setDrafts(cur);openDrafts();render()})}
function requestLicense(){if(!db.user.remote)return toast('Demo ihany: tsy misy fangatahana alefa.');let cfg=db.settings||{};modal('Fangatahana licence','<form id="lf"><div class="notice">Ampidiro ny vola sy ny référence hita amin’ny porofo. Tsy ekena ho azy ny fandoavana.</div><div class="field" style="margin-top:12px"><label>Vola nalefa (Ar)</label><input name="amount" type="number" min="1" value="'+(+cfg.price||'')+'" required></div><div class="field"><label>Référence Mobile Money</label><input name="reference" required></div></form>','Alefa amin’ny mpitantana',async d=>{let f=Object.fromEntries(new FormData($('#lf')));try{let x=await apiReq('/api/license-requests','POST',{amount:+f.amount,reference:f.reference});d.close();toast('Voaray ny fangatahana '+x.request.id+'. Miandry fanamarinana.')}catch(e){if(offline){saveDraft('license-request',{amount:+f.amount,reference:f.reference},'Fangatahana licence · '+f.reference);d.close();render();toast('Tsy misy internet: voatahiry ho drafitra ny fangatahana.')}else toast(e.message)}})}
async function saveProfile(){let f=$('#profileform'),name=f.elements.name.value.trim(),currentPass=f.elements.currentPass?f.elements.currentPass.value:'';if(name.length<2)return toast('Ampidiro ny anarana.');if(db.user.remote){try{let x=await apiReq('/api/profile','PATCH',{name,currentPass});db.user={...db.user,...x.user,remote:true}}catch(e){return toast(e.message)}}else db.user.name=name;save();render();toast('Voatahiry ny anarana ao amin’ilay kaonty.')}
async function savePassword(){let f=$('#passform'),currentPass=f.elements.currentPass.value,newPass=f.elements.newPass.value;if(newPass.length<8)return toast('8 farafahakeliny ny mot de passe vaovao.');try{await apiReq('/api/password','PATCH',{currentPass,newPass});f.reset();toast('Voahova ny mot de passe.')}catch(e){toast(e.message)}}

async function openPendingDrivers(){
  if(db.user&&db.user.role!=='guichet')return toast('Guichetier ihany no afaka manamarina chauffeur.');
  let list=[];
  if(db.user&&db.user.remote){
    try{
      let res=await apiReq('/api/guichet/pending-drivers');
      list=res.accounts||[];
    }catch(e){
      return toast(e.message||'Tsy afaka naka ny lisitry ny chauffeur miandry.');
    }
  }else{
    list=(db.accounts||[]).filter(x=>['driver','parcelDriver'].includes(x.role)&&x.coop===db.user.coop&&!x.approved);
  }
  let rows=list.map(x=>'<div class="parcel"><div><b>'+esc(x.name||'Chauffeur')+'</b><div class="muted">'+esc(x.phone||'')+' · '+esc(x.vehicle||'')+' · '+role(x.role)+'</div><div class="muted">Koperativa: '+esc(x.coop||'')+'</div></div><button type="button" class="btn small" data-approve-driver="'+esc(x.phone||'')+'">Hankatoa</button></div>').join('');
  modal('Chauffeur miandry fankatoavana',rows||'<div class="empty">Tsy misy chauffeur miandry fankatoavana amin’izao.</div>','Akatona',d=>d.close());
  $$('[data-approve-driver]').forEach(btn=>{
    btn.onclick=async()=>{
      let ph=btn.dataset.approveDriver;
      if(db.user&&db.user.remote){
        try{
          await apiReq('/api/guichet/approve-driver','POST',{phone:ph});
          toast('Voamarina ny kaonty chauffeur.');
          openPendingDrivers();
        }catch(e){
          toast(e.message||'Tsy afaka nankatoa.');
        }
      }else{
        let acc=(db.accounts||[]).find(x=>x.phone===ph);
        if(acc){acc.approved=true;save();}
        toast('Voamarina ny kaonty chauffeur.');
        openPendingDrivers();
      }
    };
  });
}

function action(a){if(a==='logout'){let remote=db.user&&db.user.remote;if(remote){apiReq('/api/logout','POST').catch(()=>{});db=emptyRemoteDb()}else db.user=null;save();render()}if(a==='newtrip')newTrip();if(a==='pendingdrivers')openPendingDrivers();if(a==='newparcel')newParcel();if(a==='search'){qfrom=$('#qfrom').value;qto=$('#qto').value;render()}if(a==='login')doLogin();if(a==='register')register();if(a==='forgot')toast('Amin’ny dika tena izy dia halefa SMS misy kaody fanamarinana.');if(a==='license')requestLicense();if(a==='profile-save')saveProfile();if(a==='pass-save')savePassword();if(a==='drafts')openDrafts()}
async function doLogin(){let p=$('#phone').value,pass=$('#password').value;try{let x=await apiReq('/api/login','POST',{phone:p,pass});await enterRemote(x)}catch(e){let a=db.accounts.find(x=>normPhone(x.phone)===normPhone(p)&&x.pass===pass);if(a){db.user=a;save();render()}else toast(e.message||'Tsy hita ny kaonty. Andramo ny demo.')}}
function modal(title,content,button,fn){let d=$('#modal');d.innerHTML='<div class="modalhead"><b>'+title+'</b><button class="close" data-close>×</button></div><div class="modalbody">'+content+'</div><div class="modalfoot"><button class="btn outline" data-close>Hiverina</button><button class="btn" id="modalok">'+button+'</button></div>';if(!d.open)d.showModal();Array.from(d.querySelectorAll('[data-close]')).forEach(x=>x.onclick=()=>d.close());$('#modalok').onclick=async()=>{let form=d.querySelector('form');if(form&&!form.reportValidity())return;let b=$('#modalok');b.disabled=true;try{await fn(d)}finally{if(d.open)b.disabled=false}}}
function imageData(file){return new Promise((resolve,reject)=>{let img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{let scale=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',.68))};img.onerror=reject;img.src=url})}
function register(){let html='<form id="rf"><div class="field"><label>Anjara asa</label><select name="role" id="regrole" required><option value="" selected disabled>Safidio ny anjara asa</option><option value="guichet">Guichetier</option><option value="driver">Chauffeur taxi-brousse</option><option value="parcelDriver">Chauffeur colis</option><option value="passenger">Mpandeha</option><option value="owner">Tompona fiara</option></select></div><div id="regfields" class="formgrid" style="margin-top:12px"></div><div class="notice" id="regnotice">Safidio aloha ny anjara asa.</div></form>';modal('Mamorona kaonty',html,'Misoratra anarana',async d=>{let form=$('#rf'),a=Object.fromEntries(new FormData(form));for(let k of ['idFront','idBack','coopAuthorization','driverLicense','carteGrise','vehiclePhoto','selfie']){let hiddenEl=form.elements[k];if(hiddenEl&&hiddenEl.value&&hiddenEl.value.startsWith('data:image/'))a[k]=hiddenEl.value;else if(hiddenEl&&hiddenEl.required)return toast('Ampiasao ny Camera / Scan Camera haka sary aloha.')}try{let x=await apiReq('/api/register','POST',a);if(x.pending){d.close();toast(x.message);return}await enterRemote(x);d.close();toast('Vita ny kaonty.')}catch(e){toast(e.message)}});let roleField=$('#regrole'),container=$('#regfields'),notice=$('#regnotice');function renderFields(){let r=roleField.value;if(!r){container.innerHTML='';notice.textContent='Safidio aloha ny anjara asa.';return}let base='<div class="field wide"><label>Anarana sy fanampin’anarana</label><input name="name" required></div><div class="field"><label>Laharana finday</label><input name="phone" type="tel" inputmode="tel" required></div><div class="field"><label>Mot de passe (8 farafahakeliny)</label><input name="pass" type="password" minlength="8" required></div>';let img=(n,l,mode,isScan)=>'<div class="field"><label>'+l+'</label><input type="hidden" name="'+n+'" required><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><button type="button" class="btn small secondary" data-cam-field="'+n+'" data-cam-label="'+esc(l)+'" data-cam-facing="'+(mode||'environment')+'" data-cam-scan="'+(isScan?'1':'0')+'">'+(isScan?'Scan Camera':'Sokafy Camera')+'</button><span class="muted" id="cam_status_'+n+'">Tsy mbola nalaina</span></div><img id="cam_prev_'+n+'" alt="" style="display:none;width:100%;max-height:140px;object-fit:cover;border-radius:10px;margin-top:8px;"></div>';if(r==='passenger'){container.innerHTML=base;notice.textContent='Maimaim-poana ny kaonty mpandeha.';return}if(r==='guichet'){container.innerHTML=base+'<div class="field"><label>Koperativa misy azy</label><input name="coop" required></div><div class="field"><label>Toerana iasany</label><input name="workplace" required></div>'+img('idFront','Karapanondro recto')+img('idBack','Karapanondro verso')+img('coopAuthorization','Taratasy fahazoan-dalana avy amin’ny koperativa')+img('selfie','Selfie mazava');notice.textContent='Ny Admin no manamarina ny kaonty guichetier alohan’ny hampiasana azy.';return}container.innerHTML=base+'<div class="field"><label>Koperativa misy azy</label><input name="coop" required></div><div class="field"><label>Laharan’ny fiara</label><input name="vehicle" required></div>'+img('idFront','Karapanondro recto')+img('idBack','Karapanondro verso')+img('driverLicense','Permis de conduire')+img('vehiclePhoto','Sarin’ny fiara')+img('selfie','Selfie mazava');notice.textContent='Miandry fankatoavan’ny Admin ny kaonty chauffeur alohan’ny hidirana.'}function bindCamButtons(){$('[data-cam-field]').forEach(btn=>{btn.onclick=async()=>{try{const b64=await openCameraScanner(btn.dataset.camLabel,btn.dataset.camFacing,btn.dataset.camScan==='1');const f=form.elements[btn.dataset.camField];if(f)f.value=b64;const st=document.getElementById('cam_status_'+btn.dataset.camField);if(st)st.textContent='Voaray ny sary';const pv=document.getElementById('cam_prev_'+btn.dataset.camField);if(pv){pv.src=b64;pv.style.display='block';}}catch(_){}}})}const origRenderFields=renderFields;renderFields=function(){origRenderFields();bindCamButtons();};roleField.onchange=renderFields;renderFields()}
const DEFAULT_MG_PLACES = [
  "Antananarivo Renivohitra","Antananarivo Atsimondrano","Antananarivo Avaradrano","Ambohidratrimo","Andramasina","Anjozorobe","Ankazobe","Manjakandriana",
  "Antsirabe I","Antsirabe II","Ambatolampy","Antanifotsy","Betafo","Faratsiho","Mandoto",
  "Toamasina I","Toamasina II","Ambatondrazaka","Amparafaravola","Andilamena","Anosibe An'ala","Fenoarivo Atsinanana","Maroantsetra","Mananara Avaratra","Sainte-Marie","Vatomandry","Mahanoro","Brickaville",
  "Mahajanga I","Mahajanga II","Ambato-Boeni","Marovoay","Mitsinjo","Soalala","Maevatanana","Kandreho","Tsaratanana","Port-Bergé","Mampikony","Mandritsara","Befandriana-Avaratra","Antsohihy","Analalava","Bealanana",
  "Fianarantsoa I","Fianarantsoa II","Ambalavao","Ambohimahasoa","Ikalamavony","Lalangina","Vohibato","Ambositra","Ambatofinandrahana","Fandriana","Manandriana","Manakara","Vohipeno","Farafangana","Vangaindrano","Midongy-Atsimo","Befotaka","Nosy Varika","Mananjary","Ifanadiana",
  "Toliara I","Toliara II","Amboasary-Atsimo","Ambovombe-Androy","Bekily","Beloha","Tsihombe","Betioky-Atsimo","Ampanihy-Ouest","Ankazoabo","Benenitra","Beroroha","Morombe","Sakaraha","Morondava","Belo sur Tsiribihina","Mahabo","Manja","Miandrivazo",
  "Antsiranana I","Antsiranana II","Ambanja","Ambilobe","Nosy Be","Sambava","Antalaha","Andapa","Vohemar"
];
function getMgPlaces(){
  try{
    const extra=JSON.parse(localStorage.getItem("diamora_custom_places")||"[]");
    return Array.from(new Set([...DEFAULT_MG_PLACES,...(Array.isArray(extra)?extra:[])]));
  }catch{return DEFAULT_MG_PLACES.slice()}
}
function addCustomPlace(name){
  const clean=String(name||"").trim();
  if(!clean)return;
  const places=getMgPlaces();
  if(!places.some(p=>p.toLowerCase()===clean.toLowerCase())){
    const extra=places.filter(p=>!DEFAULT_MG_PLACES.includes(p));
    extra.push(clean);
    localStorage.setItem("diamora_custom_places",JSON.stringify(extra));
  }
}
function newTrip(){if(db.user.role!=='guichet')return toast('Guichetier ihany no mamorona dia.');let today=new Date().toISOString().slice(0,10),wp=db.user.workplace||db.user.coop||'',opts=getMgPlaces().map(p=>'<option value="'+esc(p)+'"></option>').join('');modal('Mamorona dia','<form id="tf"><div class="formgrid"><div class="field"><label>Karazana dia</label><select name="kind" id="tripkind"><option value="taxi">Taxi-brousse</option><option value="parcel">Fitaterana colis</option></select></div><div class="field"><label>Laharana fiara</label><input name="vehicle" id="vehicleinput" required placeholder="1234 TAA"></div><div class="field"><label>Chauffeur</label><input name="driver" id="driverinput"></div><div class="field"><label>Guichetier</label><input name="guichetName" value="'+esc(db.user.name||'')+'" readonly></div><div class="field"><label>Toerana iaingana</label><input name="from" value="'+esc(wp)+'" required></div><div class="field"><label>Toerana haleha (Commune / Distrika)</label><div style="display:flex;gap:6px"><input name="to" id="toinput" list="mgplaceslist" required placeholder="Safidio na soraty" style="flex:1"><button type="button" class="btn small secondary" id="addplacebtn">+ Manampy toerana</button></div><datalist id="mgplaceslist">'+opts+'</datalist></div><div class="field"><label>Daty</label><input name="date" type="date" value="'+today+'" required></div><div class="field"><label>Ora iaingana</label><input name="time" type="time" value="08:30"></div><div class="field"><label>Ora hanaovana antso</label><input name="call" type="time" value="07:00"></div><div class="field" id="seatfield"><label>Isan’ny seza</label><input name="seats" type="number" value="22" min="2"></div><div class="field" id="benchfield"><label>Seza isaky ny banquette</label><input name="perBench" type="number" value="4" min="1" max="8"></div><div class="field" id="farefield"><label>Sarandalana (Ar)</label><input name="fare" type="number" value="25000" min="0"></div><div class="field"><label>Anjara guichetier (%)</label><input name="share" type="number" value="0" min="0" max="100"></div></div></form>','Avoaka ny dia',async d=>{let x=Object.fromEntries(new FormData($('#tf')));x.guichetName=db.user.name||'';if(x.to)addCustomPlace(x.to);x.seats=x.kind==='parcel'?0:+x.seats;x.perBench=x.kind==='parcel'?0:+x.perBench;x.fare=x.kind==='parcel'?0:+x.fare;x.share=+x.share;if(db.user.remote){try{await apiReq('/api/trips','POST',x);await syncRemote()}catch(e){if(offline){saveDraft('trip',x,'Dia: '+x.from+' → '+x.to+' ('+x.vehicle+')');d.close();render();return toast('Tsy misy internet: voatahiry ho drafitra ny dia.')}return toast(e.message)}}else{x.id='D-'+Math.floor(100+Math.random()*899);x.bookings=[];db.trips.unshift(x);save()}d.close();page='trips';render();toast('Voatahiry ny dia.')});if(db.user.remote)$('#driverinput').disabled=true;let lookup=async()=>{let plate=$('#vehicleinput').value;if(db.user.remote){$('#driverinput').value='Mitady chauffeur…';try{let x=await apiReq('/api/vehicles/lookup?plate='+encodeURIComponent(plate)+'&kind='+$('#tripkind').value);$('#driverinput').value=x.driver?x.driver.name:'Tsy misy chauffeur voamarina'}catch(e){$('#driverinput').value=''}}};$('#vehicleinput').onchange=lookup;if($('#addplacebtn')){$('#addplacebtn').onclick=()=>{let v=prompt('Ampidiro ny anaran’ny toerana / commune / distrika:');if(v&&v.trim()){addCustomPlace(v.trim());let dl=$('#mgplaceslist');if(dl)dl.innerHTML=getMgPlaces().map(p=>'<option value="'+esc(p)+'"></option>').join('');if($('#toinput'))$('#toinput').value=v.trim();toast('Voaray ny toerana vaovao.')}}};$('#tripkind').onchange=()=>{let parcel=$('#tripkind').value==='parcel';$('#seatfield').style.display=parcel?'none':'';$('#benchfield').style.display=parcel?'none':'';$('#farefield').style.display=parcel?'none':'';lookup()}}
function newParcel(){if(db.user.role!=='guichet')return toast('Ny guichetier no mandray colis.');let options=db.trips.map(t=>'<option value="'+t.id+'">'+esc(t.from)+' → '+esc(t.to)+' · '+esc(t.vehicle)+'</option>').join('');modal('Mandray colis','<form id="pf"><div class="formgrid"><div class="field"><label>Anaran’entana</label><input name="item" required></div><div class="field"><label>Lanja</label><input name="weight" placeholder="2 kg"></div><div class="field"><label>Mpandefa</label><input name="from" required></div><div class="field"><label>Findain’ny mpandefa</label><input name="phone" required></div><div class="field"><label>Mpandray</label><input name="to" required></div><div class="field"><label>Toerana hametrahana</label><input name="place" required></div><div class="field"><label>Dia</label><select name="trip" required>'+options+'</select></div><div class="field"><label>Sarany (Ar)</label><input name="price" type="number" min="0" required></div><div class="field"><label>Vola voaloa (Ar)</label><input name="paid" type="number" min="0" value="0"></div><div class="field"><label>Sarin’ny colis</label><input type="file" name="photo" accept="image/*" capture="environment"></div></div><div class="notice">Ny mpandefa colis no mandoa ny sarany. Hotehirizina amin’ny server na amin’ity fitaovana ity ny sary, arakaraka ny kaonty ampiasaina.</div></form>','Tehirizo',async d=>{let p=Object.fromEntries(new FormData($('#pf'))),file=$('#pf [name=photo]').files[0];p.price=+p.price;p.paid=+p.paid;if(file)p.photo=await imageData(file);if(db.user.remote){try{await apiReq('/api/parcels','POST',p);await syncRemote()}catch(e){if(offline){saveDraft('parcel',p,'Colis: '+p.item+' ('+p.from+')');d.close();render();return toast('Tsy misy internet: voatahiry ho drafitra ny colis.')}return toast(e.message)}}else{p.id='C-'+Math.floor(10000+Math.random()*89999);p.status='Voaray tao amin’ny guichet';p.updated=new Date().toISOString();p.updatedBy=db.user.name;db.parcels.unshift(p);save()}d.close();page='parcels';render();toast('Voatahiry ny colis.')})}
function occupiedMap(t){let map={};t.bookings.filter(b=>b.status==='confirmed').forEach(b=>b.seat.forEach(n=>map[n]=b));return map}
/* DIAMORA_SEAT_ICONS_V1 */
function diamoraWheelSvg(){
  return '<svg class="seat-ico wheel-ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 14v7"/><path d="M10 11.5 3.5 9.5"/><path d="M14 11.5 20.5 9.5"/></svg>';
}
function diamoraSeatSvg(){
  return '<svg class="seat-ico chair-ico" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5a2 2 0 0 1 4 0v6h6a2 2 0 0 1 2 2v5H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M7 18v2"/><path d="M18 18v2"/></svg>';
}
function seatgrid(t,read,showNames){let map=occupiedMap(t),per=Math.max(1,+t.perBench||4),total=Math.max(2,+t.seats||0),html='<div class="seatfront">EO ALOHA · '+esc(t.vehicle)+'</div><div class="seatrows">';html+='<div class="seatrow front" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button type="button" class="seat driver" disabled>Chauffeur</button>'+seatCell(1,map,read,showNames)+(total>=2?seatCell(2,map,read,showNames):'')+'</div>';let remain=Math.max(0,total-2),rows=Math.ceil(remain/per);for(let r=0;r<rows;r++){html+='<div class="seatrow" style="grid-template-columns:repeat('+per+',minmax(0,1fr))">';for(let c=0;c<per;c++){let n=3+r*per+c;if(n>total)html+='<div></div>';else html+=seatCell(n,map,read,showNames)}html+='</div>'}html+='</div>';return html}
function seatCell(n,map,read,showNames){let b=map[n];if(b)return '<button type="button" class="seat taken" '+(showNames?'data-occupied="'+n+'"':'')+'>'+diamoraSeatSvg()+'<span class="seat-num">'+n+'</span>'+(showNames?'<small>'+esc(b.name||'Voamarina')+'</small>':'')+'</button>';return '<button type="button" class="seat free" '+(read?'':'data-seat="'+n+'"')+'>'+diamoraSeatSvg()+'<span class="seat-num">'+n+'</span></button>'}
function totals(t){let bs=t.bookings.filter(b=>b.status==='confirmed'),fare=bs.reduce((a,b)=>a+t.fare*b.count,0),paid=bs.reduce((a,b)=>a+(+b.paid||0),0);return {fare,paid,due:Math.max(0,fare-paid),refund:Math.max(0,paid-fare),share:Math.round(fare*(+t.share||0)/100)}}
let selecting=[];
function openTrip(id){let t=db.trips.find(x=>x.id===id);if(!t)return;if(t.kind==='parcel'){let items=db.parcels.filter(p=>p.trip===t.id);let rows=items.map(p=>'<div class="parcel"><div><b>'+esc(p.item)+'</b><div class="muted">'+esc(p.id)+' · '+esc(p.from)+' → '+esc(p.place)+' · '+esc(p.weight)+'</div><div class="muted">'+esc(p.status)+' · '+cash(p.price)+' · '+(p.paid<p.price?'Mbola tsy voaloa':'Voaloa')+'</div></div><button class="btn small secondary" data-parcel="'+p.id+'">Antsipiriany</button></div>').join('');modal(esc(t.from)+' → '+esc(t.to),'<div class="muted">'+dstr(t.date)+' · '+esc(t.time)+' · Fiara '+esc(t.vehicle)+' · Chauffeur '+esc(t.driver)+'</div><h3 class="sectiontitle" style="margin-top:17px">Colis amin’ity dia ity</h3>'+ (rows||'<div class="empty">Mbola tsy misy colis mifandray amin’ity dia ity.</div>'),db.user.role==='guichet'?'Hiverina':'Akatona',d=>d.close());$$('[data-parcel]').forEach(b=>b.onclick=()=>openParcel(b.dataset.parcel));return}
let r=db.user.role,can=r==='guichet',staff=can||r==='driver';selecting=[];let sum=totals(t),list=staff?t.bookings.filter(b=>b.status==='confirmed').map(b=>'<div class="parcel"><div><b>'+esc(b.name||'Mpandeha')+'</b><div class="muted">'+(can?esc(b.phone)+' · ':'')+'Seza '+b.seat.join(', ')+' · '+b.count+' olona</div><div class="muted">Saran-dalana '+cash(t.fare*b.count)+' · Voaloa '+cash(b.paid)+' · '+(b.paid>t.fare*b.count?'Averina '+cash(b.paid-t.fare*b.count):'Sisa '+cash(t.fare*b.count-b.paid))+'</div></div>'+(can?'<span class="badge">Voamarina</span>':'')+'</div>').join(''):'<div class="notice">Tsy aseho amin’ny mpandeha hafa ny anarana sy ny antsipirian’ny famandrihana.</div>';/* PENDING_SECTION_HOOK */
  let pendingList=(t.bookings||[]).filter(b=>b.status==='pending');
  let pendingHtml=can?'<h3 class="sectiontitle" style="margin-top:17px">Fiche mpandeha tsy mbola tafiditra ('+pendingList.length+')</h3>'+(pendingList.length?pendingList.map((b,idx)=>'<div class="parcel"><div><b>'+esc(b.name||'Mpandeha')+'</b><div class="muted">'+esc(b.phone||'')+' · Seza '+(Array.isArray(b.seat)?b.seat.join(', '):esc(b.seat||''))+' · '+(b.count||1)+' olona</div><div class="muted">Karazana: '+esc(b.stopType||'directe')+' · Saran-dalana '+cash(b.totalAmount||(t.fare*(b.count||1)))+' · Voaloa '+cash(b.paid||0)+'</div></div><button type="button" class="btn small" data-approve-pending="'+idx+'">Hankatoa fidirana</button></div>').join(''):'<div class="empty">Tsy misy fiche mpandeha miandry fankatoavana.</div>'):'';
  
let summary=staff?'<div class="grid stats" style="grid-template-columns:repeat(2,1fr);margin:16px 0">'+stat('Sarandalana voarakitra',cash(sum.fare),'Mpandeha voamarina')+stat('Vola voaray',cash(sum.paid),'Tsy azo ovain’ny chauffeur')+stat('Vola mbola aloa',cash(sum.due),sum.refund?'Vola averina '+cash(sum.refund):'Araka ny sarandalana')+stat('Anjara guichetier',cash(sum.share),'Taha '+(+t.share||0)+'%')+'</div>':'';let content='<div class="row"><div><b>'+dstr(t.date)+' · '+esc(t.time)+'</b><div class="muted">Antso '+esc(t.call)+' · '+esc(t.vehicle)+' · '+cash(t.fare)+'/olona</div></div><span class="badge">'+free(t)+' malalaka</span></div><div class="seatlayout" id="seatgrid">'+seatgrid(t,!['guichet','passenger'].includes(r),staff)+'</div><div class="legend"><span><i class="dot"></i>Malalaka</span><span><i class="dot taken"></i>Voamarina</span></div>'+(can?'<div id="selinfo" class="notice">Safidio seza iray na maromaro rehefa avy niantso ny mpandeha.</div>':'')+summary+'<h3 class="sectiontitle" style="margin-top:17px">'+(staff?'Lisitra ho entina':'Fampahalalana')+'</h3>'+list+pendingHtml;modal(esc(t.from)+' → '+esc(t.to),content,can?'Ampidiro reservation':'Akatona',d=>{if(!can){d.close();return}if(!selecting.length)return toast('Safidio aloha ny seza.');bookingForm(t,d)});if(['guichet','passenger'].includes(r)){bindModalSeats(t);Array.from(document.querySelectorAll('#modal [data-seat]')).forEach(el=>{el.onclick=()=>{let n=+el.dataset.seat;if(selecting.includes(n))selecting=selecting.filter(x=>x!==n);else selecting.push(n);selecting.sort((x,y)=>x-y);bookingForm(t)}})}if(staff){$$('[data-occupied]').forEach(b=>b.onclick=()=>occupied(+b.dataset.occupied,t.id))}
  if(can){
    $$('[data-approve-pending]').forEach(btn=>{
      btn.onclick=()=>{
        let i=+btn.dataset.approvePending;
        let pend=(t.bookings||[]).filter(b=>b.status==='pending');
        let target=pend[i];
        if(!target)return;
        target.status='confirmed';
        save();
        toast('Voankatoa ny fidirana: '+(target.name||'Mpandeha'));
        openTrip(t.id);
      };
    });
  }
  }
function bindModalSeats(t){$$('[data-seat]').forEach(b=>b.onclick=()=>{let n=+b.dataset.seat;selecting=selecting.includes(n)?selecting.filter(x=>x!==n):selecting.concat(n);b.classList.toggle('waiting',selecting.includes(n));$('#selinfo').textContent='Seza '+selecting.slice().sort((a,b)=>a-b).join(', ')+' · '+selecting.length+' olona · '+cash(t.fare*selecting.length)})}
function bookingForm(t,d){ /* PENDING_FICHE_HOOK */let seats=selecting.slice().sort((a,b)=>a-b);let content='<form id="bf"><div class="notice">Seza '+seats.join(', ')+' · '+seats.length+' olona · '+cash(t.fare*seats.length)+'. Ampidiro rehefa avy niantso.</div><div class="formgrid" style="margin-top:12px"><div class="field"><label>Anarana (tsy voatery)</label><input name="name"></div><div class="field"><label>Fanampin’anarana</label><input name="surname"></div><div class="field"><label>Laharana finday</label><input name="phone" required></div><div class="field"><label>Vola voaloa (Ar)</label><input name="paid" type="number" value="0" min="0"></div><div class="field"><label>CIN (tsy voatery)</label><input name="cin"></div><div class="field"><label>Adiresy (tsy voatery)</label><input name="address"></div></div></form>';modal('Fiche mpandeha',content,'Hamafiso',async m=>{let f=new FormData($('#bf')),name=(f.get('name')+' '+f.get('surname')).trim(),phoneValue=normPhone(f.get('phone'));if(!phoneValue)return toast('Ampidiro ny laharana finday.');if(!db.user.remote){let passenger=db.accounts.find(a=>normPhone(a.phone)===phoneValue&&a.role==='passenger');if(passenger&&reservationCount(phoneValue)>=6&&(!passenger.subUntil||Date.parse(passenger.subUntil)<Date.now()))return toast('Efa mihoatra ny 6 réservation tao anatin’ny 45 andro. Mila abonnement ny mpandeha.');if(seats.some(n=>occupiedMap(t)[n]))return toast('Efa voafandrika ny seza iray.');t.bookings.push({id:'R-'+Date.now(),name,phone:phoneValue,seat:seats,count:seats.length,paid:+f.get('paid'),createdAt:new Date().toISOString(),cin:f.get('cin'),address:f.get('address'),status:'confirmed'});save()}else{try{await apiReq('/api/trips/'+encodeURIComponent(t.id)+'/bookings','POST',{name,phone:phoneValue,seat:seats,paid:+f.get('paid'),cin:f.get('cin'),address:f.get('address'),stopType:(document.querySelector('#bf [name="stopType"]')||{}).value||'directe',stopPlace:(document.querySelector('#bf [name="stopPlace"]')||{}).value||'',payMode:(document.querySelector('#bf [name="payMode"]')||{}).value||'',status:(db.user&&db.user.role==='passenger')?'pending':'confirmed'});await syncRemote()}catch(e){if(offline){saveDraft('booking',{tripId:t.id,name,phone:phoneValue,seat:seats,paid:+f.get('paid'),cin:f.get('cin'),address:f.get('address')},'Réservation: '+t.from+' → '+t.to+' (Seza '+seats.join(',')+')');m.close();render();return toast('Tsy misy internet: voatahiry ho drafitra ny réservation.')}return toast(e.message)}}m.close();openTrip(t.id);toast('Voamarina ny réservation.')})}
function occupied(n,id){let t=db.trips.find(x=>x.id===id&&x.bookings.some(b=>b.seat.includes(n)&&b.status==='confirmed'));if(!t)return;let b=t.bookings.find(x=>x.seat.includes(n)&&x.status==='confirmed');let actions='<div class="notice">Seza '+n+' · '+esc(b.name)+' · '+esc(b.phone)+'</div><div class="toolbar" style="margin-top:14px"><a class="btn" href="tel:'+esc(b.phone)+'">Hiantso</a><a class="btn secondary" href="sms:'+esc(b.phone)+'">Handefa SMS</a><button class="btn outline" id="editbook">Hanova</button><button class="btn small" style="background:#fff0ed;color:#b64d44" id="cancelbook">Hanafoana</button></div>';modal('Réservation voamarina',actions,'Akatona',d=>d.close());$('#editbook').onclick=()=>editBooking(t,b);$('#cancelbook').onclick=async()=>{if(!confirm('Hanafoana ny réservation sy hanafaka ny seza ve?'))return;if(db.user.remote){try{await apiReq('/api/bookings/'+encodeURIComponent(b.id),'PATCH',{status:'cancelled'});await syncRemote()}catch(e){return toast(e.message)}}else{b.status='cancelled';b.cancelledAt=new Date().toISOString();save()}$('#modal').close();openTrip(t.id);toast('Nofoanana ny réservation.')}}
function editBooking(t,b){let html='<form id="ef"><div class="field"><label>Anarana</label><input name="name" value="'+esc(b.name)+'"></div><div class="field"><label>Finday</label><input name="phone" value="'+esc(b.phone)+'" required></div><div class="field"><label>Vola voaloa (Ar)</label><input name="paid" type="number" value="'+(+b.paid||0)+'" min="0"></div><div class="field"><label>Seza (misaraka faingo)</label><input name="seat" value="'+b.seat.join(',')+'"></div></form>';modal('Hanova réservation',html,'Tehirizo',async d=>{let x=Object.fromEntries(new FormData($('#ef'))),nums=x.seat.split(',').map(v=>Number(v.trim())).filter(Boolean);if(nums.length!==b.count||new Set(nums).size!==nums.length)return toast('Ataovy mitovy amin’ny isan’ny olona ny seza, ary aza averina ny laharana.');if(nums.some(n=>n<1||n>t.seats||t.bookings.some(other=>other!==b&&other.status==='confirmed'&&other.seat.includes(n))))return toast('Misy seza efa voafandrika na tsy mety.');if(db.user.remote){try{await apiReq('/api/bookings/'+encodeURIComponent(b.id),'PATCH',{name:x.name,phone:normPhone(x.phone),paid:+x.paid,seat:nums});await syncRemote()}catch(e){return toast(e.message)}}else{b.name=x.name;b.phone=normPhone(x.phone);b.paid=+x.paid;b.seat=nums;save()}d.close();openTrip(t.id);toast('Novaina ny fiche.')})}
function openParcel(id){let p=db.parcels.find(x=>x.id===id),statuses=['Voaray tao amin’ny guichet','Napetraka tao anaty fiara','Eny an-dalana','Tonga','Nalain’ny mpandray'],pos=statuses.indexOf(p.status),can=['guichet','parcelDriver'].includes(db.user.role),isGuichet=db.user.role==='guichet';let paidField=isGuichet?'<div class="field"><label>Vola voaloa (Ar)</label><input id="ppaid" type="number" min="0" value="'+(+p.paid||0)+'"></div>':'';let html=(p.photo?'<img src="'+esc(p.photo)+'" alt="Sarin’ny colis" style="width:100%;max-height:210px;object-fit:cover;border-radius:12px;margin-bottom:12px">':'')+'<div class="row"><b>'+esc(p.item)+'</b><span class="badge">'+esc(p.status)+'</span></div><p class="muted">'+esc(p.weight)+' · '+esc(p.from)+' → '+esc(p.place)+' · Mpandray '+esc(p.to)+'</p><p class="muted">Sarany '+cash(p.price)+' · Voaloa '+cash(p.paid)+' · <b>'+(p.paid<p.price?'Mbola tsy voaloa':'Voaloa')+'</b></p>'+(p.updatedBy?'<p class="muted">Nohavaozin’i '+esc(p.updatedBy)+' · '+new Date(p.updated).toLocaleString('fr-FR')+'</p>':'')+'<div class="timeline">'+statuses.map((s,i)=>'<div class="step '+(i<=pos?'done':'')+'">'+s+'</div>').join('')+'</div>'+(can?'<div class="formgrid"><div class="field"><label>Hanavao sata</label><select id="pstatus">'+statuses.map(s=>'<option '+(p.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></div>'+paidField+'</div>':'<div class="notice">Ity ny sata farany voarakitra. Ny mpiasan’ny koperativa no manavao azy.</div>');modal('Colis '+esc(p.id),html,can?'Tehirizo':'Akatona',async d=>{if(can){let status=$('#pstatus').value,paid=isGuichet?+$('#ppaid').value:p.paid;if(db.user.remote){try{await apiReq('/api/parcels/'+encodeURIComponent(p.id),'PATCH',isGuichet?{status,paid}:{status});await syncRemote()}catch(e){return toast(e.message)}}else{p.status=status;if(isGuichet)p.paid=Math.max(0,paid||0);p.updated=new Date().toISOString();p.updatedBy=db.user.name;save()}render()}d.close()})}

window.addEventListener('online',()=>{offline=false;render()});
window.addEventListener('offline',()=>{offline=true;render()});
if(db.user&&db.user.remote){apiReq('/api/me').then(async x=>{db.user={...x.user,remote:true};await syncRemote();render()}).catch(()=>{db=emptyRemoteDb();save();render()})}else render();
setInterval(async()=>{if(!db.user||!db.user.remote||!['home','trips','parcels','track','search','license','finance'].includes(page)||$('#modal')?.open)return;let tag=document.activeElement&&document.activeElement.tagName;if(['INPUT','SELECT','TEXTAREA'].includes(tag))return;let y=window.scrollY;try{await syncRemote();render();window.scrollTo(0,y)}catch(e){}},30000);



/* MODAL_BUTTON_SAFEGUARD */
(function () {
  function closeModalEl(el) {
    if (!el) return;
    try {
      if (typeof el.close === "function" && el.open) el.close();
    } catch (_) {}
    el.removeAttribute("open");
    el.classList.remove("open", "active", "show");
    if (el.style && el.style.display === "block") el.style.display = "";
  }

  document.addEventListener("click", (ev) => {
    const closeBtn = ev.target && ev.target.closest ? ev.target.closest("[data-close], .btn-close, .close-modal") : null;
    if (closeBtn) {
      const dlg = closeBtn.closest("dialog") || document.getElementById("modal");
      if (dlg) {
        ev.preventDefault();
        closeModalEl(dlg);
      }
      return;
    }

    const txt = (ev.target && ev.target.textContent ? ev.target.textContent : "").trim().toLowerCase();
    if (ev.target && ev.target.matches && ev.target.matches("button, [role='button']")) {
      if (txt === "fermer" || txt === "akatona" || txt === "retour" || txt === "annuler") {
        const dlg = ev.target.closest("dialog") || document.getElementById("modal");
        if (dlg && (dlg.open || dlg.hasAttribute("open") || dlg.classList.contains("open"))) {
          ev.preventDefault();
          closeModalEl(dlg);
        }
      }
    }
  }, true);
})();


/* DIAMORA_FULL_WORKFLOW_V2 */
(function () {
  function fmtMinus20Min(timeStr) {
    if (!timeStr || !/^\d{1,2}:\d{2}$/.test(String(timeStr).trim())) {
      return "20 min alohan'ny ora hiangana";
    }
    const [h, m] = String(timeStr).trim().split(":").map(Number);
    let mins = h * 60 + m - 20;
    if (mins < 0) mins += 1440;
    const hh = String(Math.floor(mins / 60) % 24).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return hh + "h" + mm;
  }

  window.diaMoraAutoMsg = function (trip, passengerName) {
    const coopName = (trip && (trip.coop || trip.cooperative || trip.from)) || "Koperativa";
    const depMinus20 = fmtMinus20Min(trip && trip.time);
    const who = passengerName ? " " + passengerName : "";
    return "faly miarahaba anao" + who + " izay eo amin’ny " + coopName + " , aza tara ianao fa amin’ny " + depMinus20 + " manantena ny fanajanao fotoana, misaontra indrindra tompoko";
  };

  window.diaMoraOpenSeatActions = function (tripId, seatNum) {
    const list = (window.db && window.db.trips) || [];
    const t = list.find(x => String(x.id) === String(tripId));
    if (!t) return;
    const b = (t.bookings || []).find(x => Array.isArray(x.seat) && x.seat.includes(Number(seatNum)) && x.status !== "cancelled");
    if (!b) return;
    const cleanPhone = String(b.phone || "").replace(/[^+\d]/g, "");
    const autoText = window.diaMoraAutoMsg(t, b.name);
    const smsHref = "sms:" + cleanPhone + "?body=" + encodeURIComponent(autoText);
    const telHref = "tel:" + cleanPhone;

    const html = `
      <div id="dm-seat-panel" style="padding:12px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;margin-top:10px;">
        <div><b>Seza #${seatNum} — ${b.name || "Mpandeha"}</b> (${b.phone || ""})</div>
        <div style="font-size:13px;color:#475569;margin:6px 0;">
          Fialana: <b>${b.stopType || "directe"}</b> ${b.stopPlace ? "→ " + b.stopPlace : ""} ·
          Fandoavana: <b>${b.payMode || "Normal"}</b> ·
          Sarandalana: <b>${b.customFare != null ? b.customFare : (b.paid || 0)}</b> ·
          Sata: <b>${b.status || "pending"}</b>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
          <a href="${telHref}" style="padding:8px 12px;border-radius:8px;background:#16a34a;color:#fff;text-decoration:none;font-weight:600;">Appel</a>
          <a href="sms:${cleanPhone}" style="padding:8px 12px;border-radius:8px;background:#2563eb;color:#fff;text-decoration:none;font-weight:600;">Message</a>
          <a href="${smsHref}" style="padding:8px 12px;border-radius:8px;background:#0f766e;color:#fff;text-decoration:none;font-weight:600;">Message automatique</a>
          <button type="button" id="dm-btn-edit-seat" style="padding:8px 12px;border-radius:8px;background:#f59e0b;color:#fff;border:0;font-weight:600;cursor:pointer;">Modifier</button>
          <button type="button" id="dm-btn-confirm-seat" style="padding:8px 12px;border-radius:8px;background:#1d4ed8;color:#fff;border:0;font-weight:600;cursor:pointer;">Confirmer</button>
        </div>
        <div id="dm-edit-box" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <label>Anarana <input id="dm-ed-name" value="${b.name || ""}" style="width:100%;"></label>
            <label>Finday <input id="dm-ed-phone" value="${b.phone || ""}" style="width:100%;"></label>
            <label>Fialana
              <select id="dm-ed-stoptype" style="width:100%;">
                <option value="directe" ${b.stopType !== "tapadalana" ? "selected" : ""}>directe</option>
                <option value="tapadalana" ${b.stopType === "tapadalana" ? "selected" : ""}>tapadalana</option>
              </select>
            </label>
            <label>Toerana hialana <input id="dm-ed-stopplace" value="${b.stopPlace || ""}" style="width:100%;"></label>
            <label>Fandoavana
              <select id="dm-ed-paymode" style="width:100%;">
                <option value="Normal" ${b.payMode !== "PA" ? "selected" : ""}>Normal</option>
            '<option value="PA">PA (Payer \x27Arriv\xE9e)</option>' +
              </select>
            </label>
            <label>Sarandalana <input id="dm-ed-fare" type="number" value="${b.customFare != null ? b.customFare : (b.paid || 0)}" style="width:100%;"></label>
          </div>
          <button type="button" id="dm-btn-save-seat" style="margin-top:8px;padding:8px 14px;border-radius:8px;background:#15803d;color:#fff;border:0;font-weight:600;cursor:pointer;">Valider</button>
        </div>
      </div>
    `;

    const existing = document.getElementById("dm-seat-panel");
    if (existing) existing.remove();
    const host = document.querySelector("#modal .modalbody") || document.getElementById("modal") || document.body;
    host.insertAdjacentHTML("beforeend", html);

    document.getElementById("dm-btn-edit-seat").onclick = () => {
      const eb = document.getElementById("dm-edit-box");
      if (eb) eb.style.display = eb.style.display === "none" ? "block" : "none";
    };

    document.getElementById("dm-btn-confirm-seat").onclick = async () => {
      b.status = "confirmed";
      b.confirmedAt = new Date().toISOString();
      if (typeof window.save === "function") window.save(window.db);
      if (typeof window.render === "function") window.render();
      window.diaMoraOpenSeatActions(tripId, seatNum);
    };

    document.getElementById("dm-btn-save-seat").onclick = () => {
      b.name = document.getElementById("dm-ed-name").value.trim() || b.name;
      b.phone = document.getElementById("dm-ed-phone").value.trim() || b.phone;
      b.stopType = document.getElementById("dm-ed-stoptype").value;
      b.stopPlace = document.getElementById("dm-ed-stopplace").value.trim();
      b.payMode = document.getElementById("dm-ed-paymode").value;
      const fareVal = Number(document.getElementById("dm-ed-fare").value);
      if (!Number.isNaN(fareVal) && fareVal >= 0) {
        b.customFare = fareVal;
        if (b.payMode !== "PA") b.paid = fareVal;
      }
      if (typeof window.save === "function") window.save(window.db);
      if (typeof window.render === "function") window.render();
      window.diaMoraOpenSeatActions(tripId, seatNum);
    };
  };
})();


/* DATA_OCCUPIED_ATTR_FIX */
document.addEventListener("click", function (ev) {
  const el = ev.target && ev.target.closest ? ev.target.closest("[data-occupied]") : null;
  if (!el) return;
  const seatNum = Number(el.getAttribute("data-occupied") || el.dataset.occupied);
  if (!seatNum || Number.isNaN(seatNum)) return;
  const tripId = el.dataset.trip || (el.closest("[data-trip]") && el.closest("[data-trip]").dataset.trip) || window.currentTripId;
  if (tripId && typeof window.diaMoraOpenSeatActions === "function") {
    ev.preventDefault();
    ev.stopPropagation();
    window.diaMoraOpenSeatActions(tripId, seatNum);
  }
}, true);

/* DIAMORA_SEAT_GRID_4COL_V7 */
(function () {
  function arrangeSeatGrid() {
    const containers = document.querySelectorAll(".seats, .seat-grid, .bus, .seatmap");
    containers.forEach((grid) => {
      if (grid.dataset.dmArranged === "1") return;
      const seatItems = Array.from(grid.querySelectorAll("[data-seat], [data-occupied], .seat")).filter(
        (el) => !el.classList.contains("driver") && !el.dataset.dmDriver
      );
      if (!seatItems.length) return;

      // Alahatra araka ny laharana 1, 2, 3, 4...
      seatItems.sort((a, b) => {
        const na = Number(a.getAttribute("data-occupied") || a.getAttribute("data-seat") || (a.textContent || "").replace(/[^\d]/g, "") || 0);
        const nb = Number(b.getAttribute("data-occupied") || b.getAttribute("data-seat") || (b.textContent || "").replace(/[^\d]/g, "") || 0);
        return na - nb;
      });

      // Esory izay marika chauffeur taloha raha misy dia avereno apetraka madio eo aloha
      Array.from(grid.querySelectorAll(".driver, [data-dm-driver]")).forEach((d) => d.remove());

      grid.style.display = "grid";
      grid.style.gridTemplateColumns = "repeat(4, minmax(0, 1fr))";
      grid.style.gap = "8px";
      grid.style.alignItems = "stretch";

      const drv = document.createElement("div");
      drv.setAttribute("data-dm-driver", "1");
      drv.className = "driver";
      drv.textContent = "Chauffeur";
      drv.style.cssText =
        "grid-column: span 2; display:flex; align-items:center; justify-content:center; " +
        "padding:10px 8px; border-radius:8px; background:#1e293b; color:#fff; font-weight:700; " +
        "user-select:none; pointer-events:none;";

      grid.innerHTML = "";
      grid.appendChild(drv);
      seatItems.forEach((item) => {
        item.style.gridColumn = "span 1";
        grid.appendChild(item);
      });
      grid.dataset.dmArranged = "1";
    });
  }

  const obs = new MutationObserver(() => arrangeSeatGrid());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") arrangeSeatGrid();
  else document.addEventListener("DOMContentLoaded", arrangeSeatGrid);
})();
/* DIAMORA_FICHE_ONLY_PAX_AND_TAPADALANA_V3 */
(function () {
  function getTrips() {
    const d = (typeof db !== "undefined" && db) ? db : (window.db || { trips: [] });
    return Array.isArray(d.trips) ? d.trips : [];
  }

  function findTripFromContext() {
    if (window.__dmTripId) {
      const byId = getTrips().find((x) => String(x.id) === String(window.__dmTripId));
      if (byId) return byId;
    }
    const seatBtn = document.querySelector("[data-seat][data-trip], [data-trip-id]");
    if (seatBtn) {
      const tid = seatBtn.getAttribute("data-trip") || seatBtn.getAttribute("data-trip-id");
      const byAttr = getTrips().find((x) => String(x.id) === String(tid));
      if (byAttr) {
        window.__dmTripId = byAttr.id;
        return byAttr;
      }
    }
    const headTxt = (document.body.innerText || "");
    const byRoute = getTrips().find((x) => x.from && x.to && headTxt.includes(x.from) && headTxt.includes(x.to));
    if (byRoute) {
      window.__dmTripId = byRoute.id;
      return byRoute;
    }
    return getTrips()[0] || null;
  }

  function paintSelectedSeatsGreen() {
    const sel = Array.isArray(window.__dmSeats) ? window.__dmSeats.map(Number) : [];
    document.querySelectorAll("[data-seat]").forEach((el) => {
      const num = Number(el.getAttribute("data-seat"));
      const isPicked = sel.includes(num);
      el.classList.toggle("dm-picked-green", isPicked);
      if (isPicked) {
        el.style.backgroundColor = "#16a34a";
        el.style.borderColor = "#15803d";
        el.style.color = "#ffffff";
      } else if (el.dataset && el.dataset.dmOrigBg !== undefined) {
        el.style.backgroundColor = el.dataset.dmOrigBg;
        el.style.borderColor = el.dataset.dmOrigBorder || "";
        el.style.color = el.dataset.dmOrigColor || "";
      }
    });
  }

  function snapshotSeatStyles() {
    document.querySelectorAll("[data-seat]").forEach((el) => {
      if (el.dataset && el.dataset.dmOrigBg === undefined) {
        el.dataset.dmOrigBg = el.style.backgroundColor || "";
        el.dataset.dmOrigBorder = el.style.borderColor || "";
        el.dataset.dmOrigColor = el.style.color || "";
      }
    });
  }

  function closeModalIfOpen() {
    const dlg = document.getElementById("modal");
    if (!dlg) return;
    try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); } catch (_) {}
    dlg.removeAttribute("open");
    dlg.classList.remove("open", "active", "show");
  }

  function openFicheWithSelectedSeats(trip) {
    const seats = Array.isArray(window.__dmSeats) ? window.__dmSeats.slice().sort((a, b) => a - b) : [];
    try {
      if (typeof selecting !== "undefined") {
        selecting = seats.slice();
      }
    } catch (_) {}
    window.__dmNeedExtra = false;
    closeModalIfOpen();
    setTimeout(() => {
      if (typeof bookingForm === "function" && trip) {
        bookingForm(trip);
      }
    }, 30);
  }

  document.addEventListener("click", (ev) => {
    const tripEl = ev.target && ev.target.closest ? ev.target.closest("[data-trip], [data-trip-id]") : null;
    if (tripEl) {
      const tid = tripEl.getAttribute("data-trip") || tripEl.getAttribute("data-trip-id");
      if (tid) window.__dmTripId = tid;
    }

    const seatEl = ev.target && ev.target.closest ? ev.target.closest("[data-seat]") : null;
    if (!seatEl) return;

    snapshotSeatStyles();
    const tid = seatEl.getAttribute("data-trip") || seatEl.getAttribute("data-trip-id");
    if (tid) window.__dmTripId = tid;
    else findTripFromContext();

    const seatNum = Number(seatEl.getAttribute("data-seat"));
    if (!Number.isFinite(seatNum) || seatNum <= 0) return;

    const pax = Math.max(1, Number(window.__dmPax || 1));
    let current = Array.isArray(window.__dmSeats) ? window.__dmSeats.slice() : [];

    if (window.__dmNeedExtra) {
      ev.preventDefault();
      ev.stopImmediatePropagation();

      if (current.includes(seatNum)) {
        current = current.filter((x) => x !== seatNum);
      } else if (current.length < pax) {
        current.push(seatNum);
      }
      current.sort((a, b) => a - b);
      window.__dmSeats = current;
      try { if (typeof selecting !== "undefined") selecting = current.slice(); } catch (_) {}

      paintSelectedSeatsGreen();

      const selInfo = document.getElementById("selinfo");
      const t = findTripFromContext();
      if (selInfo && t) {
        const fare = Number(t.fare || 0);
        selInfo.textContent =
          "Seza " + current.join(", ") + " · " + current.length + "/" + pax + " olona · " +
          (typeof cash === "function" ? cash(fare * current.length) : (fare * current.length + " Ar"));
      }

      if (current.length >= pax) {
        const tripToOpen = findTripFromContext();
        openFicheWithSelectedSeats(tripToOpen);
      }
    } else {
      setTimeout(() => {
        if (typeof selecting !== "undefined" && Array.isArray(selecting)) {
          window.__dmSeats = selecting.slice().sort((a, b) => a - b);
          paintSelectedSeatsGreen();
        }
      }, 20);
    }
  }, true);

  function enhanceFicheMpandeha() {
    const dlg = document.getElementById("modal");
    if (!dlg || !dlg.open) return;

    const form = dlg.querySelector("form#bf");
    if (!form) return;

    const titleEl = dlg.querySelector("#mtitle, .mhead h2, .mhead h3, h2, h3");
    const titleTxt = ((titleEl && titleEl.textContent) || "").toLowerCase();
    if (titleTxt && !titleTxt.includes("fiche mpandeha")) return;

    const t = findTripFromContext();
    const tripId = t ? t.id : window.__dmTripId;
    const maxSeats = t && Number(t.seats) > 0 ? Number(t.seats) : 50;
    const baseFare = t && Number(t.fare) > 0 ? Number(t.fare) : 0;

    if (typeof selecting !== "undefined" && Array.isArray(selecting) && selecting.length) {
      window.__dmSeats = selecting.slice().sort((a, b) => a - b);
    } else if (!Array.isArray(window.__dmSeats)) {
      window.__dmSeats = [];
    }

    let pax = Math.max(1, Number(window.__dmPax || window.__dmSeats.length || 1));
    window.__dmPax = pax;

    if (!form.querySelector("#dm-pax-bar")) {
      const bar = document.createElement("div");
      bar.id = "dm-pax-bar";
      bar.style.cssText =
        "display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:8px 10px;" +
        "border:1px solid #dbece1;border-radius:10px;background:#f6f8f6;flex-wrap:wrap;";

      const lbl = document.createElement("span");
      lbl.textContent = "Isan\x27ny mpandeha:";
      lbl.style.cssText = "font-size:12px;font-weight:700;color:#315945;";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.textContent = "-";
      decBtn.style.cssText = "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;";

      const valSpan = document.createElement("span");
      valSpan.id = "dm-btn-val";
      valSpan.textContent = String(pax);
      valSpan.style.cssText = "min-width:24px;text-align:center;font-weight:800;";

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.textContent = "+";
      incBtn.style.cssText = "width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:800;";

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.textContent = "OK";
      okBtn.style.cssText = "padding:6px 14px;border-radius:8px;background:#176b52;color:#fff;font-weight:700;border:0;cursor:pointer;";

      const infoSpan = document.createElement("span");
      infoSpan.id = "dm-btn-info";
      infoSpan.style.cssText = "font-size:12px;color:#51615a;";

      function refreshBar() {
        valSpan.textContent = String(pax);
        const curSeats = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
        const rem = Math.max(0, pax - curSeats.length);
        infoSpan.textContent =
          rem > 0
            ? "Seza: " + curSeats.join(", ") + " (ambiny: " + rem + ")"
            : "Seza: " + curSeats.join(", ");
      }

      decBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        pax = Math.max(1, pax - 1);
        window.__dmPax = pax;
        if (Array.isArray(window.__dmSeats) && window.__dmSeats.length > pax) {
          window.__dmSeats = window.__dmSeats.slice(0, pax);
          try { if (typeof selecting !== "undefined") selecting = window.__dmSeats.slice(); } catch (_) {}
        }
        refreshBar();
      };

      incBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        pax = Math.min(maxSeats, pax + 1);
        window.__dmPax = pax;
        refreshBar();
      };

      okBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.__dmPax = pax;
        const curSeats = Array.isArray(window.__dmSeats) ? window.__dmSeats : [];
        const rem = pax - curSeats.length;
        if (rem > 0) {
          window.__dmNeedExtra = true;
          closeModalIfOpen();
          if (tripId && typeof openTrip === "function") {
            openTrip(tripId);
          }
          setTimeout(() => {
            snapshotSeatStyles();
            paintSelectedSeatsGreen();
          }, 40);
          if (typeof toast === "function") {
            toast("Safidio ny seza " + rem + " ambiny (miloko maitso ny voafidy).");
          }
        } else {
          window.__dmNeedExtra = false;
          refreshBar();
        }
      };

      refreshBar();
      bar.append(lbl, decBtn, valSpan, incBtn, okBtn, infoSpan);
      form.insertBefore(bar, form.firstChild);
    }

    if (!form.querySelector("#dm-extra-trip-fields")) {
      const grid = form.querySelector(".formgrid") || form;
      const extraWrap = document.createElement("div");
      extraWrap.id = "dm-extra-trip-fields";
      extraWrap.className = "wide";
      extraWrap.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 12px;";
      extraWrap.innerHTML =
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Karazana dia / Fialana</label>' +
          '<select id="dm-r-stoptype" name="stopType">' +
            '<option value="directe">Directe (' + ((t && t.to) ? String(t.to).replace(/"/g, "&quot;") : "Farany") + ')</option>' +
            '<option value="tapadalana">Tapadalana</option>' +
          '</select>' +
        '</div>' +
        '<div class="field" id="dm-r-stopplace-wrap" style="display:none;margin-bottom:0;">' +
          '<label>Toerana hialana (Tapadalana)</label>' +
          '<input type="text" id="dm-r-stopplace" name="stopPlace" placeholder="Ampidiro ny toerana hialana">' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Sarandalana (Ar)</label>' +
          '<input type="number" id="dm-r-fare" name="customFare" min="0" value="' + baseFare + '">' +
        '</div>' +
        '<div class="field" style="margin-bottom:0;">' +
          '<label>Fandoavam-bola</label>' +
          '<select id="dm-r-paymode" name="payMode">' +
            '<option value="voaloa">Efa voaloa</option>' +
            '<option value="PA">PA (Payer \x27Arriv\xE9e)</option>' +
          '</select>' +
        '</div>';
      grid.appendChild(extraWrap);

      const stopTypeSel = form.querySelector("#dm-r-stoptype");
      const stopPlaceWrap = form.querySelector("#dm-r-stopplace-wrap");
      const stopPlaceInp = form.querySelector("#dm-r-stopplace");
      const fareInp = form.querySelector("#dm-r-fare");
      const payModeSel = form.querySelector("#dm-r-paymode");
      const paidInp = form.querySelector('input[name="paid"]');

      function syncFicheCalc() {
        const isTap = stopTypeSel.value === "tapadalana";
        stopPlaceWrap.style.display = isTap ? "block" : "none";
        if (!isTap) stopPlaceInp.value = "";
        const n = Math.max(1, Number(window.__dmPax || 1));
        const fare = Math.max(0, Number(fareInp.value || 0));
        if (payModeSel.value === "PA") {
          if (paidInp) { paidInp.value = "0"; paidInp.readOnly = true; }
        } else if (paidInp) {
          paidInp.readOnly = false;
          paidInp.value = String(fare * n);
        }
      }

      stopTypeSel.onchange = syncFicheCalc;
      fareInp.oninput = syncFicheCalc;
      payModeSel.onchange = syncFicheCalc;
      syncFicheCalc();
    }
  }

  const mo = new MutationObserver(() => {
    snapshotSeatStyles();
    paintSelectedSeatsGreen();
    enhanceFicheMpandeha();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  if (document.readyState !== "loading") {
    snapshotSeatStyles();
    enhanceFicheMpandeha();
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      snapshotSeatStyles();
      enhanceFicheMpandeha();
    });
  }
})();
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
    const cleanPhone = String(booking.phone || "").replace(/[^+\d]/g, "");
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
        "Seza #" + seatNum + " — " + (booking.name || "Mpandeha") +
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
/* DIAMORA_VISUAL_ICONS_ONLY_V1 */
(function () {
  if (!document.getElementById("dm-icons-style")) {
    const st = document.createElement("style");
    st.id = "dm-icons-style";
    st.textContent =
      ".dm-ico{display:inline-flex;align-items:center;justify-content:center;margin-right:6px;font-size:1.05em;line-height:1;vertical-align:middle;}" +
      "button, a.btn, [role='button']{display:inline-flex;align-items:center;justify-content:center;gap:4px;}";
    document.head.appendChild(st);
  }

  const EXACT_MAP = [
    { match: /^ok$/i, ico: "✅" },
    { match: /^modifier$/i, ico: "✏️" },
    { match: /^hanova$/i, ico: "✏️" },
    { match: /^appel$/i, ico: "📞" },
    { match: /^hiantso$/i, ico: "📞" },
    { match: /^sms$/i, ico: "💬" },
    { match: /^message$/i, ico: "💬" },
    { match: /^handefa sms$/i, ico: "💬" },
    { match: /^message automatique$/i, ico: "⚡" },
    { match: /^confirmer$/i, ico: "✔️" },
    { match: /^hamafiso$/i, ico: "✔️" },
    { match: /^valider$/i, ico: "✅" },
    { match: /^tehirizo$/i, ico: "💾" },
    { match: /^akatona$/i, ico: "✖️" },
    { match: /^fermer$/i, ico: "✖️" },
    { match: /^hanafoana$/i, ico: "🗑️" },
    { match: /^annuler$/i, ico: "🗑️" },
    { match: /^retour$/i, ico: "⬅️" }
  ];

  const LABEL_MAP = [
    { key: "isan'ny mpandeha", ico: "👥" },
    { key: "isan’ny mpandeha", ico: "👥" },
    { key: "anarana", ico: "👤" },
    { key: "fanampin", ico: "👤" },
    { key: "laharana finday", ico: "📱" },
    { key: "finday", ico: "📱" },
    { key: "vola voaloa", ico: "💵" },
    { key: "tavela", ico: "⏳" },
    { key: "sarandalana", ico: "🎫" },
    { key: "fandoavam-bola", ico: "💳" },
    { key: "karazana dia", ico: "🚐" },
    { key: "toerana hialana", ico: "📍" },
    { key: "cin", ico: "🪪" },
    { key: "adiresy", ico: "🏠" },
    { key: "seza", ico: "💺" }
  ];

  function decorateUI() {
    document.querySelectorAll("button, a.btn, #dm-sum-appel, #dm-sum-sms, #dm-seat-panel a").forEach((el) => {
      if (el.dataset && el.dataset.dmIcoDone === "1") return;
      if (el.hasAttribute("data-seat")) return;
      const raw = (el.textContent || "").trim();
      if (!raw || raw.length > 28) return;
      const found = EXACT_MAP.find((m) => m.match.test(raw));
      if (found) {
        const sp = document.createElement("span");
        sp.className = "dm-ico";
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = found.ico;
        el.insertBefore(sp, el.firstChild);
        el.dataset.dmIcoDone = "1";
      }
    });

    document.querySelectorAll("#modal label, #dm-pax-bar > span:first-child, #dm-booked-summary-card div").forEach((el) => {
      if (el.dataset && el.dataset.dmLblIco === "1") return;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (!txt || txt.length > 45) return;
      const hit = LABEL_MAP.find((item) => txt.startsWith(item.key));
      if (hit) {
        const sp = document.createElement("span");
        sp.className = "dm-ico";
        sp.setAttribute("aria-hidden", "true");
        sp.textContent = hit.ico;
        el.insertBefore(sp, el.firstChild);
        el.dataset.dmLblIco = "1";
      }
    });
  }

  const obs = new MutationObserver(decorateUI);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== "loading") decorateUI();
  else document.addEventListener("DOMContentLoaded", decorateUI);
})();
/* DIAMORA_TOMPONA_FIARA_NO_FREEZE_V6 */
(function () {
  if (window.__dmOwnerNoFreezeV6) return;
  window.__dmOwnerNoFreezeV6 = true;

  const DEMO_OWNER = {
    id: "demo-owner-tompona-fiara",
    name: "Tompona fiara",
    role: "owner",
    phone: "0340000099",
    carteGrise: "CG-2026-TBR",
    plate: "1234 TBA",
    status: "confirmed",
    approvedByAdmin: true,
    isDemo: true
  };

  let lastRenderedSig = "";

  function isOwnerRole(val) {
    const v = String(val || "").trim().toLowerCase();
    return v === "owner" || v === "tompona fiara" || v === "tompona_fiara";
  }

  function normPlate(p) {
    return String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function fmtMoney(n) {
    const val = Number(n) || 0;
    if (typeof cash === "function") return cash(val);
    return val.toLocaleString("fr-FR") + " Ar";
  }

  function getDbRef() {
    if (typeof db !== "undefined" && db) return db;
    if (window.db) return window.db;
    return null;
  }

  function getActiveUser(d) {
    if (typeof curUser !== "undefined" && curUser) return curUser;
    if (d && d.user) return d.user;
    if (window.curUser) return window.curUser;
    return null;
  }

  function setActiveUser(userObj) {
    try {
      if (typeof curUser !== "undefined") curUser = userObj;
    } catch (_) {}
    window.curUser = userObj;
    const d = getDbRef();
    if (d) {
      d.user = userObj;
      if (Array.isArray(d.accounts) && !d.accounts.some((a) => a && a.id === userObj.id)) {
        d.accounts.push(userObj);
      }
      if (Array.isArray(d.users) && !d.users.some((a) => a && a.id === userObj.id)) {
        d.users.push(userObj);
      }
      try {
        if (typeof save === "function") save(d);
        else if (typeof window.save === "function") window.save(d);
      } catch (_) {}
    }
    try {
      if (typeof render === "function") render();
      else if (typeof window.render === "function") window.render();
    } catch (_) {}
    lastRenderedSig = "";
    renderDedicatedOwnerInterface();
  }

  function injectDemoOwnerButton(){}

  function computeOwnerData(ownerAcc, d) {
    const plates = new Set(
      [
        ownerAcc && ownerAcc.plate,
        ownerAcc && ownerAcc.vehiclePlate,
        ownerAcc && ownerAcc.immatriculation,
        "1234 TBA",
        ...(ownerAcc && Array.isArray(ownerAcc.plates) ? ownerAcc.plates : [])
      ]
        .map(normPlate)
        .filter(Boolean)
    );

    const trips = (d && Array.isArray(d.trips)) ? d.trips : [];
    const matchedTrips = trips.filter((t) => {
      if (!t) return false;
      const tp = normPlate(t.plate || t.vehiclePlate || t.immatriculation || t.carPlate || "");
      return tp && plates.has(tp);
    });

    const tripIds = new Set(matchedTrips.map((t) => String(t.id)));
    const parcels = (d && Array.isArray(d.parcels)) ? d.parcels : [];
    const matchedParcels = parcels.filter((p) => {
      if (!p) return false;
      const pp = normPlate(p.plate || p.vehiclePlate || p.immatriculation || "");
      if (pp && plates.has(pp)) return true;
      return p.tripId != null && tripIds.has(String(p.tripId));
    });

    let totalPassengers = 0;
    let tripIncome = 0;
    const tripRows = matchedTrips.map((t) => {
      const bookings = Array.isArray(t.bookings)
        ? t.bookings.filter((b) => b && b.status !== "cancelled")
        : [];
      const pax = bookings.reduce((sum, b) => {
        const n = Array.isArray(b.seat) && b.seat.length ? b.seat.length : Number(b.count || 1);
        return sum + (Number.isFinite(n) ? n : 1);
      }, 0);
      const rev = bookings.reduce((sum, b) => {
        const n = Array.isArray(b.seat) && b.seat.length ? b.seat.length : Number(b.count || 1);
        const unitFare = b.customFare != null && Number(b.customFare) >= 0 ? Number(b.customFare) : Number(t.fare || 0);
        const amt = b.paid != null && Number(b.paid) > 0 ? Number(b.paid) : (b.payMode === "PA" ? 0 : unitFare * n);
        return sum + (Number.isFinite(amt) ? amt : 0);
      }, 0);

      totalPassengers += pax;
      tripIncome += rev;

      return {
        route: (t.from || "") + (t.to ? " -> " + t.to : "") + (t.date ? " (" + t.date + ")" : ""),
        plate: t.plate || t.vehiclePlate || t.immatriculation || "-",
        pax,
        rev
      };
    });

    let parcelIncome = 0;
    matchedParcels.forEach((p) => {
      const v = Number(p.paid != null ? p.paid : (p.price || 0));
      if (Number.isFinite(v) && v > 0) parcelIncome += v;
    });

    let expenseOut = 0;
    const expArr = (d && Array.isArray(d.expenses)) ? d.expenses : [];
    expArr.forEach((ex) => {
      if (!ex) return;
      const ep = normPlate(ex.plate || ex.vehiclePlate || ex.immatriculation || "");
      if ((ep && plates.has(ep)) || (ex.tripId != null && tripIds.has(String(ex.tripId)))) {
        const v = Number(ex.amount || ex.cost || 0);
        if (Number.isFinite(v) && v > 0) expenseOut += v;
      }
    });
    matchedTrips.forEach((t) => {
      if (Array.isArray(t.expenses)) {
        t.expenses.forEach((ex) => {
          const v = Number(ex && (ex.amount || ex.cost) || 0);
          if (Number.isFinite(v) && v > 0) expenseOut += v;
        });
      }
    });

    const totalIn = tripIncome + parcelIncome;
    return {
      plates: Array.from(plates),
      totalPassengers,
      tripIncome,
      parcelIncome,
      parcelCount: matchedParcels.length,
      totalIn,
      expenseOut,
      netBalance: totalIn - expenseOut,
      tripRows
    };
  }

  function renderDedicatedOwnerInterface() {
    const d = getDbRef();
    const u = getActiveUser(d);
    let view = document.getElementById("dm-tompona-fiara-interface");

    if (!u || !isOwnerRole(u.role)) {
      if (view) view.remove();
      lastRenderedSig = "";
      return;
    }

    const approved =
      String(u.status || "").toLowerCase() === "confirmed" ||
      String(u.status || "").toLowerCase() === "approved" ||
      u.approvedByAdmin === true;

    const data = approved ? computeOwnerData(u, d) : null;
    const sig = JSON.stringify({
      id: u.id || u.name,
      approved,
      plates: data ? data.plates : [],
      pax: data ? data.totalPassengers : 0,
      inAmt: data ? data.totalIn : 0,
      outAmt: data ? data.expenseOut : 0,
      rowsLen: data ? data.tripRows.length : 0
    });

    if (sig === lastRenderedSig && view) return;
    lastRenderedSig = sig;

    if (!view) {
      view = document.createElement("section");
      view.id = "dm-tompona-fiara-interface";
      view.style.cssText =
        "margin:14px auto;max-width:980px;padding:18px;border-radius:14px;border:1px solid #86efac;background:#ffffff;box-shadow:0 4px 16px rgba(15,81,50,0.08);";
      const host = document.querySelector("main, .main, .content, #app") || document.body;
      host.insertBefore(view, host.firstChild);
    }

    if (!approved) {
      view.innerHTML =
        '<div style="font-size:17px;font-weight:800;color:#b45309;margin-bottom:6px;">Interface Tompona fiara - Miandry confirmation Admin</div>' +
        '<div style="font-size:13px;color:#334155;">Carte grise: <b>' +
        String(u.carteGrise || u.license || "-") +
        "</b>. Mila fankatoavana avy amin\x27ny Admin vao misokatra ny synchronisation automatique.</div>";
      return;
    }

    const platesLabel = data.plates.length ? data.plates.join(", ") : "-";

    view.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid #e2e8f0;margin-bottom:14px;">' +
        "<div>" +
          '<div style="font-size:18px;font-weight:800;color:#0f5132;">Interface manokana - Tompona fiara</div>' +
          '<div style="font-size:12px;color:#475569;">Synchronisation automatique amin\x27ny laharana: <b>' + platesLabel + "</b> ? Carte grise: <b>" + String(u.carteGrise || "CG-2026-TBR") + "</b></div>" +
        "</div>" +
        '<span style="padding:5px 12px;border-radius:999px;background:#dcfce7;color:#166534;font-weight:700;font-size:12px;">Voamarina Admin</span>' +
      "</div>" +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-bottom:14px;">' +
        '<div style="padding:12px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">' +
          '<div style="font-size:12px;color:#64748b;">Isan\x27ny mpandeha</div>' +
          '<div style="font-size:20px;font-weight:800;color:#0f172a;">' + data.totalPassengers + "</div>" +
        "</div>" +
        '<div style="padding:12px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;">' +
          '<div style="font-size:12px;color:#166534;">Vola miditra (Dia + Colis)</div>' +
          '<div style="font-size:20px;font-weight:800;color:#15803d;">' + fmtMoney(data.totalIn) + "</div>" +
          '<div style="font-size:11px;color:#475569;">Dia: ' + fmtMoney(data.tripIncome) + " ? Colis (" + data.parcelCount + "): " + fmtMoney(data.parcelIncome) + "</div>" +
        "</div>" +
        '<div style="padding:12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;">' +
          '<div style="font-size:12px;color:#991b1b;">Vola mivoaka</div>' +
          '<div style="font-size:20px;font-weight:800;color:#b91c1c;">' + fmtMoney(data.expenseOut) + "</div>" +
        "</div>" +
        '<div style="padding:12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;">' +
          '<div style="font-size:12px;color:#1e40af;">Ambiny (Vola miditra - mivoaka)</div>' +
          '<div style="font-size:20px;font-weight:800;color:#1d4ed8;">' + fmtMoney(data.netBalance) + "</div>" +
        "</div>" +
      "</div>" +
      '<div style="font-weight:700;font-size:13px;color:#1e293b;margin-bottom:6px;">Isan\x27ny mpandeha sy vola azo isaky ny dia:</div>' +
      (data.tripRows.length
        ? '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:13px;">' +
            '<thead><tr style="text-align:left;border-bottom:1px solid #cbd5e1;color:#475569;">' +
              '<th style="padding:6px 8px;">Dia</th>' +
              '<th style="padding:6px 8px;">Laharana</th>' +
              '<th style="padding:6px 8px;">Mpandeha</th>' +
              '<th style="padding:6px 8px;">Vola azo</th>' +
            "</tr></thead><tbody>" +
            data.tripRows
              .map(
                (r) =>
                  '<tr style="border-bottom:1px solid #f1f5f9;">' +
                    '<td style="padding:6px 8px;">' + String(r.route || "-") + "</td>" +
                    '<td style="padding:6px 8px;">' + String(r.plate || "-") + "</td>" +
                    '<td style="padding:6px 8px;"><b>' + r.pax + "</b></td>" +
                    '<td style="padding:6px 8px;"><b style="color:#15803d;">' + fmtMoney(r.rev) + "</b></td>" +
                  "</tr>"
              )
              .join("") +
          "</tbody></table></div>"
        : '<div style="font-size:12px;color:#64748b;">Tsy mbola misy dia voarakitra ho an\x27ity laharana fiara ity.</div>');
  }

  document.addEventListener("click", function () {
    setTimeout(function () {
      injectDemoOwnerButton();
      renderDedicatedOwnerInterface();
    }, 50);
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      injectDemoOwnerButton();
      renderDedicatedOwnerInterface();
    }, { once: true });
  } else {
    injectDemoOwnerButton();
    renderDedicatedOwnerInterface();
  }
})();
/* DIAMORA_NAV_ICONS_FIX_V1 */
(function () {
  if (window.__dmNavIconsFixV1) return;
  window.__dmNavIconsFixV1 = true;

  const SVG_ICONS = {
    home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>',
    trip: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M3 12h18"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/></svg>',
    parcel: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>',
    account: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>',
    more: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="6" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="18" r="1.6"/></svg>'
  };

  function isGarbledSymbolText(s) {
    const t = String(s || "").trim();
    if (!t) return false;
    if (/[�ÃÂâ]/.test(t)) return true;
    const lettersOnly = t.replace(/[^A-Za-z?-?]/g, "");
    return lettersOnly.length === 0 && t.length <= 6;
  }

  function pickIconKey(labelText) {
    const k = String(labelText || "").toLowerCase();
    if (k.includes("fandraisana") || k.includes("accueil") || k.includes("home")) return "home";
    if (k.includes("dia") || k.includes("trajet") || k.includes("trip")) return "trip";
    if (k.includes("colis") || k.includes("entana")) return "parcel";
    if (k.includes("kaonty") || k.includes("compte") || k.includes("profil")) return "account";
    return "more";
  }

  function replaceBottomBarMojibake() {
    const navItems = document.querySelectorAll(
      "nav a, nav button, footer a, footer button, .bottom-nav a, .bottom-nav button, .tabbar a, .tabbar button, [role='tab'], [role='tablist'] button"
    );

    navItems.forEach((item) => {
      const fullTxt = String(item.textContent || "").trim();
      const iconKey = pickIconKey(fullTxt);

      item.querySelectorAll("*").forEach((child) => {
        if (child.tagName === "SVG" || child.closest("svg")) return;
        if (child.children.length === 0) {
          const ct = String(child.textContent || "").trim();
          if (isGarbledSymbolText(ct)) {
            let holder = child.querySelector("[data-dm-svg='1']");
            if (!holder) {
              child.textContent = "";
              holder = document.createElement("span");
              holder.setAttribute("data-dm-svg", "1");
              holder.style.display = "inline-flex";
              holder.style.alignItems = "center";
              holder.style.justifyContent = "center";
              holder.innerHTML = SVG_ICONS[iconKey] || SVG_ICONS.more;
              child.appendChild(holder);
            }
          }
        }
      });

      Array.from(item.childNodes).forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const nt = String(node.nodeValue || "").trim();
          if (isGarbledSymbolText(nt)) {
            const sp = document.createElement("span");
            sp.setAttribute("data-dm-svg", "1");
            sp.style.display = "inline-flex";
            sp.style.alignItems = "center";
            sp.style.justifyContent = "center";
            sp.innerHTML = SVG_ICONS[iconKey] || SVG_ICONS.more;
            node.parentNode.replaceChild(sp, node);
          }
        }
      });
    });
  }

  document.addEventListener("click", function () {
    setTimeout(replaceBottomBarMojibake, 60);
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", replaceBottomBarMojibake, { once: true });
  } else {
    replaceBottomBarMojibake();
  }
})();

/* DIAMORA_CAMERA_SCAN_REGISTER */
function openCameraScanner(label, facingMode, isScanDoc){
  return new Promise((resolve, reject)=>{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      toast("Tsy zakain?ity fitaovana ity ny fakan-tsary mivantana.");
      return reject(new Error("Camera unavailable"));
    }
    const wrap=document.createElement("div");
    wrap.id="dm-cam-scanner";
    wrap.style.cssText="position:fixed;inset:0;z-index:99999;background:#0b1220;color:#fff;display:flex;flex-direction:column;justify-content:space-between;padding:14px;";
    const scanFrame=isScanDoc
      ? '<div style="position:absolute;inset:12%;border:2px dashed #38bdf8;border-radius:12px;pointer-events:none;box-shadow:0 0 0 9999px rgba(2,6,23,0.42);"></div>'
      : '<div style="position:absolute;inset:10% 18%;border:2px solid rgba(255,255,255,0.75);border-radius:999px;pointer-events:none;box-shadow:0 0 0 9999px rgba(2,6,23,0.35);"></div>';
    wrap.innerHTML=
      '<div style="display:flex;justify-content:space-between;align-items:center;">'+
        '<b>'+(isScanDoc?'Scan Camera ? ':'Camera ? ')+esc(label)+'</b>'+
        '<button type="button" id="dmCamCancel" style="padding:6px 12px;border-radius:8px;border:0;background:#ef4444;color:#fff;font-weight:700;">Akatona</button>'+
      '</div>'+
      '<div style="position:relative;flex:1;margin:12px 0;border-radius:14px;overflow:hidden;background:#000;display:flex;align-items:center;justify-content:center;">'+
        '<video id="dmCamVideo" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;"></video>'+
        scanFrame+
      '</div>'+
      '<div style="display:flex;justify-content:center;gap:12px;">'+
        '<button type="button" id="dmCamSnap" style="padding:12px 22px;border-radius:999px;border:0;background:#16a34a;color:#fff;font-weight:800;font-size:15px;">'+(isScanDoc?'Alao ny Scan':'Raiso ny sary')+'</button>'+
      '</div>';
    document.body.appendChild(wrap);
    let stream=null;
    const cleanup=()=>{
      if(stream){stream.getTracks().forEach(t=>{try{t.stop()}catch(_){}})}
      if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
    };
    document.getElementById("dmCamCancel").onclick=()=>{cleanup();reject(new Error("Cancelled"));};
    navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:facingMode||"environment"}},
      audio:false
    }).then(s=>{
      stream=s;
      const vid=document.getElementById("dmCamVideo");
      vid.srcObject=s;
      document.getElementById("dmCamSnap").onclick=()=>{
        const vw=vid.videoWidth||1280, vh=vid.videoHeight||720;
        const scale=Math.min(1,1000/Math.max(vw,vh));
        const c=document.createElement("canvas");
        c.width=Math.round(vw*scale);
        c.height=Math.round(vh*scale);
        c.getContext("2d").drawImage(vid,0,0,c.width,c.height);
        const dataUrl=c.toDataURL("image/jpeg",0.72);
        cleanup();
        resolve(dataUrl);
      };
    }).catch(err=>{
      cleanup();
      toast("Tsy nahazo alalana hampiasa fakan-tsary ("+(err&&err.message?err.message:"Camera")+").");
      reject(err);
    });
  });
}

/* DIAMORA_PROD_SPRINTER_BRANDING_V1 */
(function(){
  if (window.__dmProdSprinterV1) return;
  window.__dmProdSprinterV1 = true;

  const SPRINTER_LOGO_SVG =
    '<svg viewBox="0 0 120 56" width="54" height="28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Sprinter DiaMora">' +
      '<rect x="6" y="10" width="92" height="32" rx="7" fill="#0f766e"/>' +
      '<path d="M98 16h10l6 11v15H98V16z" fill="#115e59"/>' +
      '<rect x="14" y="15" width="16" height="11" rx="2" fill="#e0f2fe"/>' +
      '<rect x="34" y="15" width="16" height="11" rx="2" fill="#e0f2fe"/>' +
      '<rect x="54" y="15" width="16" height="11" rx="2" fill="#e0f2fe"/>' +
      '<rect x="74" y="15" width="16" height="11" rx="2" fill="#e0f2fe"/>' +
      '<path d="M100 18h6l4 8h-10v-8z" fill="#bae6fd"/>' +
      '<rect x="6" y="30" width="108" height="4" fill="#f59e0b"/>' +
      '<circle cx="28" cy="44" r="7" fill="#0f172a"/><circle cx="28" cy="44" r="3" fill="#cbd5e1"/>' +
      '<circle cx="92" cy="44" r="7" fill="#0f172a"/><circle cx="92" cy="44" r="3" fill="#cbd5e1"/>' +
    '</svg>';

  function hideDemoButtons(){
    document.querySelectorAll("button, a").forEach(el=>{
      const t = (el.textContent || "").trim().toLowerCase();
      if (t.includes("demo") || el.id === "dm-demo-owner-btn") {
        el.style.display = "none";
      }
    });
  }

  function applySprinterBranding(){
    hideDemoButtons();
    // Soloina ny logo sy teny faneva eo amin'ny lohany / fidirana
    document.querySelectorAll(".brand, .logo, header h1, .login-title").forEach(el=>{
      if (!el.dataset.dmSprinterApplied) {
        el.dataset.dmSprinterApplied = "1";
        el.innerHTML =
          '<span style="display:inline-flex;align-items:center;gap:10px;vertical-align:middle;">' +
            SPRINTER_LOGO_SVG +
            '<span><strong style="display:block;line-height:1.1;">DiaMora</strong>' +
            '<small style="font-size:12px;font-weight:600;color:#0f766e;">Fitaterana mirindra ny dia mora</small></span>' +
          '</span>';
      }
    });
    document.querySelectorAll(".subtitle, .tagline, .brand-sub").forEach(el=>{
      el.textContent = "Fitaterana mirindra ny dia mora";
    });
  }

  function showSprinterSplash(){
    if (document.getElementById("dm-sprinter-splash")) return;
    const style = document.createElement("style");
    style.textContent =
      "@keyframes dmDriveSprinter{0%{transform:translateX(-115%);}45%{transform:translateX(0%);}75%{transform:translateX(0%);}100%{transform:translateX(120%);}}" +
      "@keyframes dmWheelSpin{0%{transform:translateY(0);}50%{transform:translateY(-1.5px);}100%{transform:translateY(0);}}" +
      "@keyframes dmPassWave{0%,100%{transform:translateY(0);}50%{transform:translateY(-3px);}}";
    document.head.appendChild(style);

    const splash = document.createElement("div");
    splash.id = "dm-sprinter-splash";
    splash.style.cssText = "position:fixed;inset:0;z-index:999999;background:linear-gradient(160deg,#064e3b 0%,#0f766e 55%,#0284c7 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;overflow:hidden;transition:opacity 0.45s ease;";
    splash.innerHTML =
      '<div style="width:100%;max-width:360px;overflow:hidden;padding:12px 0;">' +
        '<div style="animation:dmDriveSprinter 2.4s cubic-bezier(.22,.8,.36,1) forwards;">' +
          '<svg viewBox="0 0 260 110" width="100%" height="110" fill="none" xmlns="http://www.w3.org/2000/svg" style="animation:dmWheelSpin 0.35s infinite;">' +
            '<!-- Sprinter Body -->' +
            '<rect x="14" y="20" width="184" height="62" rx="12" fill="#ffffff"/>' +
            '<path d="M198 30h24l16 22v30h-40V30z" fill="#f1f5f9"/>' +
            '<!-- Varavarankely + Mpandeha ao anatiny -->' +
            '<rect x="26" y="29" width="34" height="22" rx="4" fill="#bae6fd"/>' +
            '<circle cx="43" cy="38" r="4.5" fill="#0f172a" style="animation:dmPassWave 0.7s infinite;"/>' +
            '<path d="M35 51c1.5-5 14.5-5 16 0" fill="#0284c7"/>' +
            '<rect x="68" y="29" width="34" height="22" rx="4" fill="#bae6fd"/>' +
            '<circle cx="85" cy="38" r="4.5" fill="#0f172a" style="animation:dmPassWave 0.7s 0.15s infinite;"/>' +
            '<path d="M77 51c1.5-5 14.5-5 16 0" fill="#f59e0b"/>' +
            '<rect x="110" y="29" width="34" height="22" rx="4" fill="#bae6fd"/>' +
            '<circle cx="127" cy="38" r="4.5" fill="#0f172a" style="animation:dmPassWave 0.7s 0.3s infinite;"/>' +
            '<path d="M119 51c1.5-5 14.5-5 16 0" fill="#10b981"/>' +
            '<rect x="152" y="29" width="34" height="22" rx="4" fill="#bae6fd"/>' +
            '<circle cx="169" cy="38" r="4.5" fill="#0f172a"/>' +
            '<path d="M161 51c1.5-5 14.5-5 16 0" fill="#6366f1"/>' +
            '<!-- Chauffeur eo aloha -->' +
            '<path d="M203 34h16l11 16h-27V34z" fill="#7dd3fc"/>' +
            '<circle cx="212" cy="43" r="4.2" fill="#0f172a"/>' +
            '<!-- Tsipika haingo -->' +
            '<rect x="14" y="58" width="224" height="7" fill="#f59e0b"/>' +
            '<!-- Kodiarana -->' +
            '<circle cx="62" cy="84" r="14" fill="#0f172a"/><circle cx="62" cy="84" r="6" fill="#cbd5e1"/>' +
            '<circle cx="192" cy="84" r="14" fill="#0f172a"/><circle cx="192" cy="84" r="6" fill="#cbd5e1"/>' +
          '</svg>' +
        '</div>' +
      '</div>' +
      '<div style="height:3px;width:240px;background:rgba(255,255,255,0.35);border-radius:99px;margin-bottom:14px;"></div>' +
      '<div style="font-size:24px;font-weight:900;letter-spacing:0.5px;">DiaMora</div>' +
      '<div style="font-size:15px;font-weight:600;color:#fef3c7;margin-top:4px;text-align:center;">Fitaterana mirindra ny dia mora</div>';

    document.body.appendChild(splash);
    setTimeout(()=>{
      splash.style.opacity = "0";
      setTimeout(()=>{ if(splash.parentNode) splash.parentNode.removeChild(splash); }, 450);
    }, 2200);
  }

  document.addEventListener("DOMContentLoaded", ()=>{
    showSprinterSplash();
    applySprinterBranding();
  });
  window.addEventListener("load", applySprinterBranding);
  setInterval(applySprinterBranding, 1200);
})();

/* DIAMORA_VERSION_CHECK_V1 */
(function(){
  if (window.__dmVerCheckV1) return;
  window.__dmVerCheckV1 = true;
  const CURRENT_APP_VERSION = "1.0.1";
  const API_BASE = (window.DIAMORA_API_BASE || "https://diamora-serveur.onrender.com").replace(/\/$/, "");

  function parseVer(v){
    return String(v || "0.0.0").split(".").map(n => parseInt(n, 10) || 0);
  }
  function isNewerVersion(remote, local){
    const a = parseVer(remote), b = parseVer(local);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const x = a[i] || 0, y = b[i] || 0;
      if (x > y) return true;
      if (x < y) return false;
    }
    return false;
  }

  async function checkAppUpdate(){
    try {
      const res = await fetch(API_BASE + "/api/app-version", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.latestVersion && isNewerVersion(data.latestVersion, CURRENT_APP_VERSION)) {
        if (document.getElementById("dm-update-banner")) return;
        const bar = document.createElement("div");
        bar.id = "dm-update-banner";
        bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:14px;z-index:99998;background:#0f172a;color:#fff;padding:12px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;";
        const linkHtml = data.apkUrl
          ? '<a href="' + String(data.apkUrl).replace(/"/g, "&quot;") + '" target="_blank" rel="noopener" style="padding:7px 12px;border-radius:8px;background:#16a34a;color:#fff;font-weight:700;text-decoration:none;white-space:nowrap;">Haka v' + String(data.latestVersion).replace(/</g, "&lt;") + '</a>'
          : '<span style="padding:5px 10px;border-radius:8px;background:#0284c7;font-weight:700;white-space:nowrap;">v' + String(data.latestVersion).replace(/</g, "&lt;") + '</span>';
        bar.innerHTML =
          '<div><b>Mise ? jour (v' + String(data.latestVersion).replace(/</g, "&lt;") + ')</b><div style="color:#cbd5e1;font-size:12px;">' + String(data.message || "Misy fanavaozana vaovao.").replace(/</g, "&lt;") + '</div></div>' +
          '<div style="display:flex;align-items:center;gap:6px;">' + linkHtml + '<button type="button" id="dmCloseUpd" style="background:transparent;color:#94a3b8;border:0;font-size:16px;cursor:pointer;">?</button></div>';
        document.body.appendChild(bar);
        document.getElementById("dmCloseUpd").onclick = () => bar.remove();
      }
    } catch (_) {}
  }

  window.addEventListener("load", () => setTimeout(checkAppUpdate, 2600));
})();

/* DIAMORA_SETTINGS_ABOUT_OWNER_SYNC_V1 */
(function(){
  if (window.__dmSettingsAboutOwnerV1) return;
  window.__dmSettingsAboutOwnerV1 = true;

  const API_BASE = (window.DIAMORA_API_BASE || "https://diamora-serveur.onrender.com").replace(/\/$/, "");
  const I18N = {
    mg: {
      settings: "Param?tres",
      about: "? propos",
      langLabel: "Fiteny / Langue",
      themeLabel: "Endrika / Th?me",
      themeLight: "Mazava (Clair)",
      themeDark: "Maizina (Sombre)",
      themeAuto: "Auto (Rafitra)",
      saveClose: "Tehirizo sy akatona",
      close: "Akatona",
      slogan: "Fitaterana mirindra ny dia mora",
      devTitle: "Mpamorona (D?veloppeur)",
      companyTitle: "Orinasa (Soci?t?)",
      emailTitle: "Mailaka (Email)",
      phoneTitle: "Finday (T?l?phone)",
      onlineSynced: "Mifandray mivantana (Online)",
      syncNow: "Havaozy izao"
    },
    fr: {
      settings: "Param?tres",
      about: "? propos",
      langLabel: "Langue / Fiteny",
      themeLabel: "Th?me / Endrika",
      themeLight: "Clair (Mazava)",
      themeDark: "Sombre (Maizina)",
      themeAuto: "Auto (Syst?me)",
      saveClose: "Enregistrer et fermer",
      close: "Fermer",
      slogan: "Fitaterana mirindra ny dia mora",
      devTitle: "D?veloppeur",
      companyTitle: "Soci?t?",
      emailTitle: "Email",
      phoneTitle: "T?l?phone",
      onlineSynced: "Synchronis? en ligne (Online)",
      syncNow: "Actualiser"
    }
  };

  function getLang(){ return localStorage.getItem("dm_lang") || "mg"; }
  function getTheme(){ return localStorage.getItem("dm_theme") || "light"; }
  function t(k){ const l = getLang(); return (I18N[l] && I18N[l][k]) || I18N.mg[k] || k; }

  function applyThemeAndLang(){
    const theme = getTheme();
    const isDark = theme === "dark" || (theme === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.dmTheme = isDark ? "dark" : "light";
    document.documentElement.lang = getLang();

    let st = document.getElementById("dm-theme-style");
    if (!st) {
      st = document.createElement("style");
      st.id = "dm-theme-style";
      document.head.appendChild(st);
    }
    st.textContent = isDark
      ? "body{background:#0f172a !important;color:#f1f5f9 !important;} .card,.panel,.box,dialog,.modal-content,form{background:#1e293b !important;color:#f1f5f9 !important;border-color:#334155 !important;} input,select,textarea{background:#0f172a !important;color:#f8fafc !important;border-color:#475569 !important;} .muted,small{color:#94a3b8 !important;}"
      : "";

    const lang = getLang();
    const dict = lang === "fr"
      ? {
          "Misoratra anarana": "S'inscrire",
          "Mamorona kaonty": "Cr?er un compte",
          "Hiditra": "Se connecter",
          "Hivoaka": "D?connexion",
          "Dia": "Trajets",
          "Colis": "Colis",
          "Mpitan-tsoratra": "Guichet",
          "Kaonty": "Compte"
        }
      : {
          "S'inscrire": "Misoratra anarana",
          "Cr?er un compte": "Mamorona kaonty",
          "Se connecter": "Hiditra",
          "D?connexion": "Hivoaka",
          "Trajets": "Dia",
          "Compte": "Kaonty"
        };

    document.querySelectorAll("button, a, h1, h2, h3, label").forEach(el => {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (dict[txt]) el.textContent = dict[txt];
      }
    });
  }

  function openSettingsModal(){
    const old = document.getElementById("dm-settings-modal");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "dm-settings-modal";
    wrap.style.cssText = "position:fixed;inset:0;z-index:99997;background:rgba(2,6,23,.62);display:flex;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML =
      '<div style="width:100%;max-width:400px;background:#fff;color:#0f172a;border-radius:16px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.3);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">' +
          '<strong style="font-size:17px;">?? ' + t("settings") + '</strong>' +
          '<button type="button" id="dmSetX" style="border:0;background:transparent;font-size:18px;cursor:pointer;">?</button>' +
        '</div>' +
        '<div style="margin-bottom:12px;">' +
          '<label style="display:block;font-weight:700;margin-bottom:6px;">' + t("langLabel") + '</label>' +
          '<select id="dmSelLang" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;">' +
            '<option value="mg"' + (getLang()==="mg"?" selected":"") + '>Malagasy</option>' +
            '<option value="fr"' + (getLang()==="fr"?" selected":"") + '>Fran?ais</option>' +
          '</select>' +
        '</div>' +
        '<div style="margin-bottom:16px;">' +
          '<label style="display:block;font-weight:700;margin-bottom:6px;">' + t("themeLabel") + '</label>' +
          '<select id="dmSelTheme" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;">' +
            '<option value="light"' + (getTheme()==="light"?" selected":"") + '>' + t("themeLight") + '</option>' +
            '<option value="dark"' + (getTheme()==="dark"?" selected":"") + '>' + t("themeDark") + '</option>' +
            '<option value="auto"' + (getTheme()==="auto"?" selected":"") + '>' + t("themeAuto") + '</option>' +
          '</select>' +
        '</div>' +
        '<button type="button" id="dmSaveSet" style="width:100%;padding:11px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">' + t("saveClose") + '</button>' +
      '</div>';
    document.body.appendChild(wrap);
    document.getElementById("dmSetX").onclick = () => wrap.remove();
    document.getElementById("dmSaveSet").onclick = () => {
      localStorage.setItem("dm_lang", document.getElementById("dmSelLang").value);
      localStorage.setItem("dm_theme", document.getElementById("dmSelTheme").value);
      applyThemeAndLang();
      injectTopUtilityBar();
      wrap.remove();
    };
  }

  function openAboutModal(){
    const old = document.getElementById("dm-about-modal");
    if (old) old.remove();
    const wrap = document.createElement("div");
    wrap.id = "dm-about-modal";
    wrap.style.cssText = "position:fixed;inset:0;z-index:99997;background:rgba(2,6,23,.62);display:flex;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML =
      '<div style="width:100%;max-width:420px;background:#fff;color:#0f172a;border-radius:16px;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,.3);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<strong style="font-size:18px;color:#0f766e;">?? ' + t("about") + ' ? DiaMora</strong>' +
          '<button type="button" id="dmAbtX" style="border:0;background:transparent;font-size:18px;cursor:pointer;">?</button>' +
        '</div>' +
        '<div style="font-size:13px;color:#0284c7;font-weight:700;margin-bottom:14px;">' + t("slogan") + '</div>' +
        '<div style="display:grid;gap:10px;font-size:14px;background:#f8fafc;padding:14px;border-radius:12px;border:1px solid #e2e8f0;color:#0f172a;">' +
          '<div><span style="color:#64748b;font-size:12px;display:block;">' + t("devTitle") + '</span><strong>NJARAHARIMANANA Ars?ne</strong></div>' +
          '<div><span style="color:#64748b;font-size:12px;display:block;">' + t("companyTitle") + '</span><strong>Soci?t? Anonyme AMS</strong></div>' +
          '<div><span style="color:#64748b;font-size:12px;display:block;">' + t("emailTitle") + '</span><a href="mailto:ams-mg@hotmail.com" style="color:#0f766e;font-weight:700;text-decoration:none;">ams-mg@hotmail.com</a></div>' +
          '<div><span style="color:#64748b;font-size:12px;display:block;">' + t("phoneTitle") + '</span><a href="tel:+261348048736" style="color:#0f766e;font-weight:700;text-decoration:none;">+261 34 80 487 36</a></div>' +
        '</div>' +
        '<button type="button" id="dmCloseAbt" style="margin-top:16px;width:100%;padding:10px;border:0;border-radius:10px;background:#0f172a;color:#fff;font-weight:700;cursor:pointer;">' + t("close") + '</button>' +
      '</div>';
    document.body.appendChild(wrap);
    document.getElementById("dmAbtX").onclick = () => wrap.remove();
    document.getElementById("dmCloseAbt").onclick = () => wrap.remove();
  }

  function injectTopUtilityBar(){
    let bar = document.getElementById("dm-utility-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "dm-utility-bar";
      bar.style.cssText = "display:flex;justify-content:flex-end;gap:8px;padding:8px 12px;background:rgba(15,118,110,0.08);border-bottom:1px solid rgba(15,118,110,0.18);";
      document.body.insertBefore(bar, document.body.firstChild);
    }
    bar.innerHTML =
      '<button type="button" id="dmOpenSetBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #0f766e;background:#fff;color:#0f766e;font-weight:700;font-size:12px;cursor:pointer;">?? ' + t("settings") + '</button>' +
      '<button type="button" id="dmOpenAbtBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #0284c7;background:#fff;color:#0284c7;font-weight:700;font-size:12px;cursor:pointer;">?? ' + t("about") + '</button>';
    document.getElementById("dmOpenSetBtn").onclick = openSettingsModal;
    document.getElementById("dmOpenAbtBtn").onclick = openAboutModal;
  }

  // Fifandraisana mivantana Online ho an'ny Tompona fiara amin'ny alalan'ny laharan-fiara
  async function syncOwnerOnlineByPlate(){
    try {
      const store = window.db || JSON.parse(localStorage.getItem("diamora_db") || "null");
      const u = store && store.user;
      if (!u || (u.role !== "owner" && u.role !== "tompona fiara" && u.role !== "tompona_fiara")) return;
      const res = await fetch(API_BASE + "/api/owner/dashboard", { credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.ok && store) {
        store.trips = Array.isArray(data.trips) ? data.trips : (store.trips || []);
        store.parcels = Array.isArray(data.parcels) ? data.parcels : (store.parcels || []);
        store.ownerDrivers = Array.isArray(data.drivers) ? data.drivers : [];
        if (store.user) {
          store.user.approved = data.approved;
          store.user.approvedByAdmin = data.approvedByAdmin;
          if (data.plates && data.plates.length) store.user.plates = data.plates;
        }
        try { localStorage.setItem("diamora_db", JSON.stringify(store)); } catch(_) {}
        if (typeof window.renderDedicatedOwnerInterface === "function") {
          window.renderDedicatedOwnerInterface();
        }
      }
    } catch (_) {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyThemeAndLang();
    injectTopUtilityBar();
    syncOwnerOnlineByPlate();
  });
  window.addEventListener("load", () => {
    applyThemeAndLang();
    injectTopUtilityBar();
    syncOwnerOnlineByPlate();
  });
  setInterval(syncOwnerOnlineByPlate, 12000);
})();

/* DIAMORA_FULL_POLISH_V2 */
(function(){
  if (window.__dmFullPolishV2) return;
  window.__dmFullPolishV2 = true;

  const API_BASE = (window.DIAMORA_API_BASE || "https://diamora-serveur.onrender.com").replace(/\/$/, "");
  function normPlate(v){ return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }

  // 1. Esory ny soratra "En ligne" ary esory ny scroll bar eo amin'ny fiandohana irery ihany
  function cleanUiAndSplash(){
    const splash = document.getElementById("dm-sprinter-splash");
    if (splash) {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      setTimeout(() => {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }, 2500);
    }
    document.querySelectorAll("span, div, small, button, p").forEach(el => {
      if (el.children.length === 0) {
        const txt = (el.textContent || "").trim();
        if (txt === "En ligne" || txt === "? En ligne" || txt === "En ligne ?") {
          el.style.display = "none";
        }
      }
    });

    // Amboarina ny icon sy toerana ny Parametres sy A propos (tsy manentsina, madio)
    const bar = document.getElementById("dm-utility-bar");
    if (bar) {
      bar.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:6px 12px;background:transparent;border-bottom:1px solid rgba(148,163,184,0.2);";
      const sBtn = document.getElementById("dmOpenSetBtn");
      const aBtn = document.getElementById("dmOpenAbtBtn");
      if (sBtn) sBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;margin-right:4px;"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Param?tres</span>';
      if (aBtn) aBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;margin-right:4px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>? propos</span>';
    }
  }

  // 2. Camera avy hatrany ho an'ny saha sary rehetra (anisan'izany ny sarin'ny colis)
  function upgradeAllImageInputsToCamera(){
    document.querySelectorAll('input[type="file"][accept*="image"]').forEach(inp => {
      if (inp.dataset.dmCamUpgraded) return;
      inp.dataset.dmCamUpgraded = "1";
      const fieldName = inp.name || ("photo_" + Math.random().toString(36).slice(2,7));
      const labelEl = inp.parentElement && inp.parentElement.querySelector("label");
      const labelText = (labelEl && labelEl.textContent) || "Sary";
      const isFront = /selfie/i.test(fieldName + " " + labelText);
      const isScan = /carte|permis|cin|id|autorisation|colis|parcel/i.test(fieldName + " " + labelText);

      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = fieldName;
      if (inp.required) hidden.required = true;

      const row = document.createElement("div");
      row.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn small secondary";
      btn.textContent = isScan ? "Scan Camera" : "Camera";
      const st = document.createElement("span");
      st.className = "muted";
      st.textContent = "Tsy mbola nalaina";
      const prev = document.createElement("img");
      prev.style.cssText = "display:none;width:100%;max-height:140px;object-fit:cover;border-radius:10px;margin-top:8px;";

      btn.onclick = async () => {
        if (typeof window.openCameraScanner === "function") {
          const b64 = await window.openCameraScanner(labelText, isFront ? "user" : "environment", isScan);
          hidden.value = b64;
          st.textContent = "Voaray ny sary";
          prev.src = b64;
          prev.style.display = "block";
        }
      };

      row.appendChild(btn);
      row.appendChild(st);
      inp.replaceWith(hidden);
      hidden.after(row, prev);
    });

    // Ampiana saha Findain'ny mpandray (receiverPhone) ao amin'ny formulaire colis (#pf) raha mbola tsy misy
    const pf = document.getElementById("pf");
    if (pf && !pf.elements.receiverPhone) {
      const toField = pf.elements.to && pf.elements.to.closest(".field");
      if (toField) {
        const div = document.createElement("div");
        div.className = "field";
        div.innerHTML = '<label>Findain?ny mpandray</label><input name="receiverPhone" type="tel" inputmode="tel" placeholder="034 00 000 00" required>';
        toField.after(div);
      }
    }
  }

  // 3. Mot de passe oubli? tena izy (manova mot de passe amin'ny serveur)
  document.addEventListener("click", (e) => {
    const trig = e.target.closest('[data-do="forgot"]');
    if (!trig) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const old = document.getElementById("dm-forgot-modal");
    if (old) old.remove();
    const m = document.createElement("div");
    m.id = "dm-forgot-modal";
    m.style.cssText = "position:fixed;inset:0;z-index:99998;background:rgba(2,6,23,.65);display:flex;align-items:center;justify-content:center;padding:16px;";
    m.innerHTML =
      '<div style="width:100%;max-width:390px;background:#fff;color:#0f172a;border-radius:16px;padding:18px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<b>Fanavaozana Mot de passe</b>' +
          '<button type="button" id="dmFgClose" style="border:0;background:transparent;font-size:18px;">?</button>' +
        '</div>' +
        '<div style="display:grid;gap:10px;">' +
          '<input id="dmFgPhone" type="tel" placeholder="Laharana finday (oh: 034...)" style="padding:10px;border-radius:8px;border:1px solid #cbd5e1;">' +
          '<input id="dmFgName" type="text" placeholder="Anarana feno ao amin?ny kaonty" style="padding:10px;border-radius:8px;border:1px solid #cbd5e1;">' +
          '<input id="dmFgPass" type="password" placeholder="Mot de passe vaovao (8+ litera)" style="padding:10px;border-radius:8px;border:1px solid #cbd5e1;">' +
          '<button type="button" id="dmFgSubmit" style="padding:11px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;">Soloina ny mot de passe</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);
    document.getElementById("dmFgClose").onclick = () => m.remove();
    document.getElementById("dmFgSubmit").onclick = async () => {
      const phoneVal = document.getElementById("dmFgPhone").value.trim();
      const nameVal = document.getElementById("dmFgName").value.trim();
      const newPass = document.getElementById("dmFgPass").value;
      try {
        const res = await fetch(API_BASE + "/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phoneVal, name: nameVal, newPass })
        });
        const data = await res.json();
        if (!res.ok) return toast(data.error || "Tsy tontosa.");
        toast(data.message || "Voasolo ny mot de passe.");
        m.remove();
      } catch (_) {
        toast("Tsy misy fifandraisana amin?ny serveur.");
      }
    };
  }, true);

  // 4. Historique ny Dia efa vita (Guichet, Chauffeur, Tompona fiara) + fifandraisana 2424-AH
  function renderTripHistoryCard(){
    const store = window.db;
    if (!store || !store.user) return;
    const role = store.user.role;
    if (!["guichet", "driver", "parcelDriver", "owner"].includes(role)) return;
    if (document.getElementById("dm-completed-trips-history")) return;

    const myPlateNorm = normPlate(store.user.vehicle || store.user.plate || "");
    const allTrips = Array.isArray(store.trips) ? store.trips : [];
    const doneTrips = allTrips.filter(t => {
      const isDone = !!(t.versementDone || t.settled || t.status === "completed" || (t.date && t.date < new Date().toISOString().slice(0,10)));
      if (!isDone) return false;
      if (role === "guichet") return !store.user.coop || !t.coop || t.coop === store.user.coop;
      if (role === "driver" || role === "parcelDriver") return !myPlateNorm || normPlate(t.vehicle) === myPlateNorm;
      if (role === "owner") return !myPlateNorm || normPlate(t.vehicle) === myPlateNorm;
      return false;
    });

    const mainEl = document.querySelector("main.main") || document.querySelector("main");
    if (!mainEl) return;
    const box = document.createElement("section");
    box.id = "dm-completed-trips-history";
    box.className = "card";
    box.style.marginTop = "14px";
    box.innerHTML =
      '<h2 class="sectiontitle">Historique ny Dia efa vita (' + doneTrips.length + ')</h2>' +
      (doneTrips.length
        ? doneTrips.slice(0, 10).map(t =>
            '<div class="trip" style="padding:8px 0;border-bottom:1px solid rgba(148,163,184,0.2);">' +
              '<div><b>' + esc(t.from || "") + ' ? ' + esc(t.to || "") + '</b>' +
              '<div class="muted">' + esc(t.date || "") + ' ? ' + esc(t.vehicle || "") + ' ? ' + esc(t.driver || "") + '</div></div>' +
            '</div>'
          ).join("")
        : '<div class="empty">Tsy mbola misy dia efa vita voarakitra.</div>');
    mainEl.appendChild(box);
  }

  setInterval(() => {
    cleanUiAndSplash();
    upgradeAllImageInputsToCamera();
    renderTripHistoryCard();
  }, 800);
})();

/* DIAMORA_CAMERA_FORCE_DIRECT_V4 */
(function(){
  if (window.__dmCamForceDirectV4) return;
  window.__dmCamForceDirectV4 = true;

  function triggerPermissionDialog(label, facingMode, retryFn){
    const old = document.getElementById("dm-cam-auto-perm");
    if (old) old.remove();
    const box = document.createElement("div");
    box.id = "dm-cam-auto-perm";
    box.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:16px;";
    box.innerHTML =
      '<div style="width:100%;max-width:380px;background:#fff;color:#0f172a;border-radius:16px;padding:18px;box-shadow:0 18px 40px rgba(0,0,0,.35);">' +
        '<div style="font-size:17px;font-weight:800;margin-bottom:8px;">Autorisation Camera</div>' +
        '<p style="font-size:14px;color:#334155;line-height:1.45;margin:0 0 14px;">Alefaso ny <b>autorisation Camera</b> ho an?ny <b>' + esc(label || "Sary") + '</b> mba hakana sary mivantana eto.</p>' +
        '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
          '<button type="button" id="dmPermCloseBtn" style="padding:10px 14px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;">Akatona</button>' +
          '<button type="button" id="dmPermRetryBtn" style="padding:10px 16px;border-radius:10px;border:0;background:#0f766e;color:#fff;font-weight:800;">Alefaso Camera</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(box);
    document.getElementById("dmPermCloseBtn").onclick = () => box.remove();
    document.getElementById("dmPermRetryBtn").onclick = () => {
      box.remove();
      if (typeof retryFn === "function") retryFn();
    };
  }

  async function openDirectCameraStream(facingMode){
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("UNSUPPORTED");
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: facingMode ? { facingMode: { ideal: facingMode } } : { facingMode: { ideal: "environment" } },
        audio: false
      });
    } catch (e) {
      if (e && (e.name === "NotAllowedError" || e.name === "PermissionDeniedError")) {
        throw e;
      }
      return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
  }

  window.openCameraScanner = function(label, facingMode, isScanDoc){
    return new Promise((resolve, reject) => {
      const start = async () => {
        try {
          const stream = await openDirectCameraStream(facingMode);
          const layer = document.createElement("div");
          layer.style.cssText = "position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-direction:column;justify-content:space-between;padding:14px;";

          const head = document.createElement("div");
          head.style.cssText = "display:flex;justify-content:space-between;align-items:center;color:#fff;margin-bottom:8px;";
          head.innerHTML = '<b>' + esc((isScanDoc ? "Scan Camera ? " : "Camera ? ") + (label || "Sary")) + '</b>';
          const xBtn = document.createElement("button");
          xBtn.type = "button";
          xBtn.textContent = "?";
          xBtn.style.cssText = "background:#1e293b;color:#fff;border:0;border-radius:8px;padding:6px 12px;font-size:16px;";
          head.appendChild(xBtn);

          const video = document.createElement("video");
          video.autoplay = true;
          video.playsInline = true;
          video.muted = true;
          video.srcObject = stream;
          video.style.cssText = "width:100%;max-height:74vh;object-fit:cover;border-radius:14px;background:#111;";

          const foot = document.createElement("div");
          foot.style.cssText = "display:flex;justify-content:center;margin-top:10px;";
          const capBtn = document.createElement("button");
          capBtn.type = "button";
          capBtn.textContent = isScanDoc ? "Alaivo Scan" : "Alaivo sary";
          capBtn.style.cssText = "padding:12px 24px;border-radius:999px;border:0;background:#16a34a;color:#fff;font-weight:800;font-size:15px;";
          foot.appendChild(capBtn);

          const stopAll = () => {
            stream.getTracks().forEach(t => t.stop());
            layer.remove();
          };

          xBtn.onclick = () => { stopAll(); reject(new Error("CANCELLED")); };
          capBtn.onclick = () => {
            const cvs = document.createElement("canvas");
            const w = video.videoWidth || 1000;
            const h = video.videoHeight || 750;
            const sc = Math.min(1, 1000 / Math.max(w, h));
            cvs.width = Math.round(w * sc);
            cvs.height = Math.round(h * sc);
            cvs.getContext("2d").drawImage(video, 0, 0, cvs.width, cvs.height);
            const out = cvs.toDataURL("image/jpeg", 0.72);
            stopAll();
            resolve(out);
          };

          layer.append(head, video, foot);
          document.body.appendChild(layer);
        } catch (err) {
          triggerPermissionDialog(label, facingMode, () => {
            start().then(resolve).catch(reject);
          });
        }
      };
      start();
    });
  };

  setInterval(() => {
    const pBtn = document.getElementById("dmParcelCamBtn");
    const pf = document.getElementById("pf");
    if (pBtn && pf && !pBtn.dataset.dmBound) {
      pBtn.dataset.dmBound = "1";
      pBtn.onclick = async () => {
        try {
          const b64 = await window.openCameraScanner("Sarin?ny colis", "environment", true);
          if (pf.elements.photo) pf.elements.photo.value = b64;
          const st = document.getElementById("dmParcelCamStatus");
          const pv = document.getElementById("dmParcelCamPrev");
          if (st) st.textContent = "Voaray ny sary";
          if (pv) { pv.src = b64; pv.style.display = "block"; }
        } catch (_) {}
      };
    }

    document.querySelectorAll('input[type="file"]').forEach(el => {
      if (el.dataset.dmReplacedV4) return;
      el.dataset.dmReplacedV4 = "1";
      const fname = el.name || ("cam_" + Math.random().toString(36).slice(2,6));
      const lbl = (el.parentElement && el.parentElement.querySelector("label") && el.parentElement.querySelector("label").textContent) || "Sary";
      const isFront = /selfie/i.test(fname + " " + lbl);
      const isScan = /carte|permis|cin|id|autorisation|colis|parcel/i.test(fname + " " + lbl);

      const hid = document.createElement("input");
      hid.type = "hidden";
      hid.name = fname;
      if (el.required) hid.required = true;

      const wrap = document.createElement("div");
      wrap.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn small secondary";
      btn.textContent = isScan ? "Scan Camera" : "Camera";
      const st = document.createElement("span");
      st.className = "muted";
      st.textContent = "Tsy mbola nalaina";
      const img = document.createElement("img");
      img.style.cssText = "display:none;width:100%;max-height:140px;object-fit:cover;border-radius:10px;margin-top:8px;";

      btn.onclick = async () => {
        try {
          const b64 = await window.openCameraScanner(lbl, isFront ? "user" : "environment", isScan);
          hid.value = b64;
          st.textContent = "Voaray ny sary";
          img.src = b64;
          img.style.display = "block";
        } catch (_) {}
      };

      wrap.append(btn, st);
      el.replaceWith(hid);
      hid.after(wrap, img);
    });
  }, 300);
})();

/* DIAMORA_ADMIN_HTML_REDIRECT */
(function(){
  function goAdminHtml(){
    if (location.hash === "#admin") {
      location.href = "./admin.html";
    }
  }
  window.addEventListener("hashchange", goAdminHtml);
  goAdminHtml();
})();
