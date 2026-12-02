const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

const startIdx = s.indexOf("async function handleApi(req, res)");
const endAnchor = "const host=process.env.HOST";
const endIdx = s.indexOf(endAnchor);

if (startIdx >= 0 && endIdx > startIdx) {
  const fixedBlock = `async function handleApi(req, res) {
  let p = new URL(req.url || '/', 'http://' + (req.headers.host || '127.0.0.1')).pathname;
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  if (!p.startsWith('/api/')) return serveStatic(req, res, p);
  let db = load(), u = auth(req);
  try {
    if(req.method==='GET'&&p==='/api/me'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let acc=(db.accounts||[]).find(a=>a.id===u.id);
      let r45=acc?count45(db,acc.phone):0;
      return send(res,200,{user:{...publicUser(acc||u),remote:true,reservations45d:r45}});
    }
    if(req.method==='POST'&&p==='/api/login'){
      let v=await body(req),ph=phone(v.phone),ip=clientIp(req);
      let wait=checkLoginLimit(ip,ph);
      if(wait)return send(res,429,{error:'Be loatra ny andrana. Andraso '+wait+' segondra.'});
      let acc=(db.accounts||[]).find(a=>phone(a.phone)===ph);
      let ok=false;
      if(acc&&acc.salt&&acc.hash){
        let h=crypto.scryptSync(String(v.pass||''),acc.salt,64).toString('hex');
        ok=crypto.timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(acc.hash,'hex'));
      }
      if(!acc||!ok){recordLoginFail(ip,ph);return send(res,401,{error:'Laharana finday na mot de passe diso.'});}
      if(acc.approved===false)return send(res,403,{error:'Miandry fankatoavan’ny Admin ity kaonty ity.'});
      clearLoginFail(ip,ph);
      let token=crypto.randomBytes(32).toString('hex');
      sessions.set(token,{user:publicUser(acc),expiresAt:Date.now()+SESSION_AGE*1000});
      let r45=count45(db,acc.phone);
      return send(res,200,{user:{...publicUser(acc),remote:true,reservations45d:r45}},{'Set-Cookie':sessionCookie(token,SESSION_AGE)});
    }
    if(req.method==='POST'&&p==='/api/logout'){
      let c=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('diamora_session='));
      let token=c&&decodeURIComponent(c.slice(c.indexOf('=')+1));
      if(token)sessions.delete(token);
      return send(res,200,{ok:true},{'Set-Cookie':'diamora_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
    }
    if(req.method==='GET'&&p==='/api/public-config'){
      return send(res,200,{ok:true,app:'DiaMora',roles:['guichet','driver','parcelDriver','passenger']});
    }
    if(req.method==='GET'&&p==='/api/trips'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let ts=(db.trips||[]).filter(t=>u.role==='passenger'?t.kind!=='parcel':u.role==='guichet'?t.coop===u.coop:u.role==='driver'?t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind!=='parcel':u.role==='parcelDriver'&&t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind==='parcel');
      return send(res,200,{trips:ts.map(t=>safeTrip(t,u))});
    }
    if(req.method==='POST'&&p==='/api/trips'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mamorona dia.'});let v=await body(req);if(!v.from||!v.to||!v.date||!v.vehicle)return send(res,400,{error:'Tsy feno ny mombamomba ny dia.'});let kind=v.kind==='parcel'?'parcel':'taxi',vehicleNo=vehicle(v.vehicle).slice(0,40),driverAcc=db.accounts.find(a =>a.approved&&a.coop===u.coop&&a.vehicle===vehicleNo&&a.role===(kind==='parcel'?'parcelDriver':'driver'));if(!driverAcc)return send(res,409,{error:'Tsy misy chauffeur voamarina mifandray amin’io laharan-fiara sy koperativa io.'});let t={id:id('D'),coop:u.coop,kind,from:String(v.from).slice(0,100),to:String(v.to).slice(0,100),date:v.date,time:v.time||'',call:v.call||'',vehicle:vehicleNo,driver:driverAcc.name,driverId:driverAcc.id,seats:v.kind==='parcel'?0:Math.max(2,Math.min(80,+v.seats||22)),perBench:v.kind==='parcel'?0:Math.max(1,Math.min(8,+v.perBench||4)),fare:Math.max(0,+v.fare||0),share:Math.max(0,Math.min(100,+v.share||0)),bookings:[],createdAt:new Date().toISOString()};db.trips.unshift(t);audit(db,u,'trip_created',t.id);save(db);return send(res,201,{trip:t})}
    let bookRoute=p.match(/^\/api\/trips\/([^/]+)\/bookings$/);
    if(req.method==='POST'&&bookRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let t=db.trips.find(x =>x.id===bookRoute[1]);if(!t)return send(res,404,{error:'Tsy hita ity dia ity.'});if(u.role==='passenger'){if(t.kind==='parcel')return send(res,403,{error:'Tsy azo avy amin’ny mpandeha ny colis.'})}else{if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet'||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity dia ity.'})}let v=await body(req),seats=(v.seat||[]).map(Number),occupied=t.bookings.filter(b=>['confirmed','pending'].includes(b.status)).flatMap(b=>b.seat);if(!phone(v.phone)||!seats.length||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||occupied.includes(n)))return send(res,409,{error:'Seza na laharana tsy mety, na efa voafandrika.'});let sender=db.accounts.find(a=>a.phone===phone(v.phone)&&a.role==='passenger'),count=db.trips.flatMap(x=>x.bookings).filter(b=>b.status==='confirmed'&&b.phone===phone(v.phone)&&Date.now()-Date.parse(b.createdAt)<=45*86400000).length;if(count>=6&&(!sender||!sender.subUntil||Date.parse(sender.subUntil)<Date.now()))return send(res,402,{error:'Efa mihoatra ny 6 réservation tao anatin’ny 45 andro. Mila abonnement.'});let b={id:id('R'),name:String(v.name||'').slice(0,100),phone:phone(v.phone),seat:seats,count:seats.length,paid:Math.max(0,+v.paid||0),stopType:String(v.stopType||'directe').slice(0,30),stopPlace:String(v.stopPlace||'').slice(0,100),payMode:String(v.payMode||'').slice(0,30),cin:String(v.cin||'').slice(0,30),address:String(v.address||'').slice(0,150),status:(u.role==='passenger'?'pending':(v.status||'confirmed')),createdAt:new Date().toISOString()};t.bookings.push(b);audit(db,u,b.status==='pending'?'booking_pending':'booking_confirmed',b.id);save(db);return send(res,201,{booking:b,trip:safeTrip(t,u)})}
    let bookingRoute=p.match(/^\/api\/bookings\/([^/]+)$/);
    if(req.method==='PATCH'&&bookingRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let t=db.trips.find(x =>x.bookings.some(b=>b.id===bookingRoute[1]));if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet'||!t||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity réservation ity.'});let b=t.bookings.find(x=>x.id===bookingRoute[1]),v=await body(req);if(v.status==='cancelled'){b.status='cancelled';b.cancelledAt=new Date().toISOString()}else if(v.status==='confirmed'){b.status='confirmed';b.confirmedAt=new Date().toISOString()}else{let seats=(v.seat||b.seat).map(Number),taken=t.bookings.filter(x=>x!==b&&['confirmed','pending'].includes(x.status)).flatMap(x=>x.seat);if(seats.length!==b.count||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||taken.includes(n)))return send(res,409,{error:'Misy seza efa voafandrika na tsy mety.'});b.name=String(v.name??b.name).slice(0,100);b.phone=phone(v.phone||b.phone);b.paid=Math.max(0,+(v.paid??b.paid));b.seat=seats}audit(db,u,'booking_updated',b.id);save(db);return send(res,200,{trip:safeTrip(t,u)})}
    if(req.method==='GET'&&p==='/api/parcels'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let ps=db.parcels.filter(x =>u.role==='guichet'?x.coop===u.coop:u.role==='passenger'?x.senderPhone===u.phone:u.role==='parcelDriver'&&db.trips.some(t=>t.id===x.trip&&t.coop===u.coop&&t.vehicle===u.vehicle));return send(res,200,{parcels:ps.map(x=>u.role==='passenger'?{...x,phone:x.senderPhone}:x)})}
    if(req.method==='POST'&&p==='/api/parcels'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no manoratra colis.'});let v=await body(req),t=db.trips.find(x =>x.id===v.trip&&x.coop===u.coop);if(!t||!v.item||!phone(v.phone))return send(res,400,{error:'Hamarino ny dia sy ny mombamomba ny colis.'});let c={id:id('C'),coop:u.coop,trip:t.id,item:String(v.item).slice(0,150),weight:String(v.weight||'').slice(0,50),from:String(v.from||'').slice(0,100),senderPhone:phone(v.phone),to:String(v.to||'').slice(0,100),place:String(v.place||'').slice(0,150),price:Math.max(0,+v.price||0),paid:Math.max(0,+v.paid||0),photo:cleanImg(v.photo),status:'Voaray tao amin’ny guichet',updated:new Date().toISOString(),updatedBy:u.name};db.parcels.unshift(c);audit(db,u,'parcel_created',c.id);save(db);return send(res,201,{parcel:c})}
    let parcelRoute=p.match(/^\/api\/parcels\/([^/]+)$/);
    if(req.method==='PATCH'&&parcelRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let c=db.parcels.find(x =>x.id===parcelRoute[1]);if(!c)return send(res,404,{error:'Tsy hita ny colis.'});let t=db.trips.find(x=>x.id===c.trip),allowed=u.role==='guichet'&&c.coop===u.coop||u.role==='parcelDriver'&&t&&t.coop===u.coop&&t.vehicle===u.vehicle;if(!allowed)return send(res,403,{error:'Tsy mahazo manavao ity colis ity.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});let v=await body(req);if(v.status)c.status=String(v.status);if(u.role==='guichet'&&v.paid!==undefined)c.paid=Math.max(0,+v.paid||0);c.updated=new Date().toISOString();c.updatedBy=u.name;audit(db,u,'parcel_updated',c.id);save(db);return send(res,200,{parcel:c})}
    if(req.method==='POST'&&p==='/api/license-requests'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let v=await body(req),r={id:id('L'),account:u.id,phone:u.phone,amount:Math.max(0,+v.amount||0),reference:String(v.reference||'').slice(0,100),status:'Miandry fanamarinana',createdAt:new Date().toISOString()};db.licenseRequests.push(r);audit(db,u,'license_requested',r.id);save(db);return send(res,201,{request:r})}
    return send(res,404,{error:'Tsy misy io lalana io.'});
  } catch(e) {
    return send(res,e.status||500,{error:e.status?e.message:'Nisy olana tamin’ny fangatahana.'});
  }
}
`;
  s = s.slice(0, startIdx) + fixedBlock + s.slice(endIdx);
}

fs.writeFileSync("server.js", s, "utf8");
console.log("Voavaha ny handleApi sy ny GET /api/trips ao amin'ny server.js.");
