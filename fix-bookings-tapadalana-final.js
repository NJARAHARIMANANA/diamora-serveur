const fs = require("fs");

// 1. Fanamboarana ny server.js: passenger afaka mamorona 'pending' + guichet afaka manova ho 'confirmed'
let s = fs.readFileSync("server.js", "utf8");

// safeTrip: avelao hahita ny pending ny guichetier (ary asehoy ny status ho an'ny passenger)
s = s.replace(
  /function safeTrip\(t,u\)\{[\s\S]*?\n\}/,
  `function safeTrip(t,u){let x={...t,bookings:t.bookings||[]};if(u.role==='passenger')x.bookings=x.bookings.filter(b=>['confirmed','pending'].includes(b.status)).map(b=>({id:b.id,seat:b.seat,count:b.count,status:b.status,stopType:b.stopType||'',stopPlace:b.stopPlace||''}));else if(u.role==='driver'||u.role==='parcelDriver'){let mine=(!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle);x.bookings=mine?x.bookings.filter(b=>b.status==='confirmed').map(b=>({id:b.id,name:b.name,phone:b.phone,seat:b.seat,count:b.count,paid:b.paid,status:b.status,stopType:b.stopType||'',stopPlace:b.stopPlace||'',payMode:b.payMode||''})):[]}return x}`
);

// POST /api/trips/:id/bookings: avelao ny passenger (status='pending') sy guichet (ownTrip)
s = s.replace(
  /let bookRoute=p\.match\(\/\^\\\/api\\\/trips\\\/\(\[\^\/\]\+\)\\\/bookings\$\/\);[\s\S]*?return send\(res,201,\{booking:b,trip:safeTrip\(t,u\)\}\)\}/,
  `let bookRoute=p.match(/^\\/api\\/trips\\/([^/]+)\\/bookings$/);
if(req.method==='POST'&&bookRoute){let t=db.trips.find(x=>x.id===bookRoute[1]);if(!t)return send(res,404,{error:'Tsy hita ity dia ity.'});if(u.role==='passenger'){if(t.kind==='parcel')return send(res,403,{error:'Tsy azo avy amin’ny mpandeha ny colis.'})}else{if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet'||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity dia ity.'})}let v=await body(req),seats=(v.seat||[]).map(Number),occupied=t.bookings.filter(b=>['confirmed','pending'].includes(b.status)).flatMap(b=>b.seat);if(!phone(v.phone)||!seats.length||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||occupied.includes(n)))return send(res,409,{error:'Seza na laharana tsy mety, na efa voafandrika.'});let sender=db.accounts.find(a=>a.phone===phone(v.phone)&&a.role==='passenger'),count=db.trips.flatMap(x=>x.bookings).filter(b=>b.status==='confirmed'&&b.phone===phone(v.phone)&&Date.now()-Date.parse(b.createdAt)<=45*86400000).length;if(count>=6&&(!sender||!sender.subUntil||Date.parse(sender.subUntil)<Date.now()))return send(res,402,{error:'Efa mihoatra ny 6 réservation tao anatin’ny 45 andro. Mila abonnement.'});let b={id:id('R'),name:String(v.name||'').slice(0,100),phone:phone(v.phone),seat:seats,count:seats.length,paid:Math.max(0,+v.paid||0),stopType:String(v.stopType||'directe').slice(0,30),stopPlace:String(v.stopPlace||'').slice(0,100),payMode:String(v.payMode||'').slice(0,30),cin:String(v.cin||'').slice(0,30),address:String(v.address||'').slice(0,150),status:(u.role==='passenger'?'pending':(v.status||'confirmed')),createdAt:new Date().toISOString()};t.bookings.push(b);audit(db,u,b.status==='pending'?'booking_pending':'booking_confirmed',b.id);save(db);return send(res,201,{booking:b,trip:safeTrip(t,u)})}`
);

// PATCH /api/bookings/:id: avelao ny guichet hanova status ho 'confirmed' na 'cancelled'
s = s.replace(
  /let bookingRoute=p\.match\(\/\^\\\/api\\\/bookings\\\/\(\[\^\/\]\+\)\$\/\);[\s\S]*?return send\(res,200,\{trip:safeTrip\(t,u\)\}\)\}/,
  `let bookingRoute=p.match(/^\\/api\\/bookings\\/([^/]+)$/);
if(req.method==='PATCH'&&bookingRoute){let t=db.trips.find(x=>x.bookings.some(b=>b.id===bookingRoute[1]));if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet'||!t||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity réservation ity.'});let b=t.bookings.find(x=>x.id===bookingRoute[1]),v=await body(req);if(v.status==='cancelled'){b.status='cancelled';b.cancelledAt=new Date().toISOString()}else if(v.status==='confirmed'){b.status='confirmed';b.confirmedAt=new Date().toISOString()}else{let seats=(v.seat||b.seat).map(Number),taken=t.bookings.filter(x=>x!==b&&['confirmed','pending'].includes(x.status)).flatMap(x=>x.seat);if(seats.length!==b.count||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||taken.includes(n)))return send(res,409,{error:'Misy seza efa voafandrika na tsy mety.'});b.name=String(v.name??b.name).slice(0,100);b.phone=phone(v.phone||b.phone);b.paid=Math.max(0,+(v.paid??b.paid));b.seat=seats}audit(db,u,'booking_updated',b.id);save(db);return send(res,200,{trip:safeTrip(t,u)})}`
);

fs.writeFileSync("server.js", s, "utf8");
console.log("Vita ny fanamboarana ny server.js.");

// 2. Fanamboarana ny app.js: mandefa stopType/stopPlace/payMode/status + auto-message rehefa tsindrina ny seza
let a = fs.readFileSync("app.js", "utf8");

a = a.replace(
  /await apiReq\('\/api\/trips\/'\+encodeURIComponent\(t\.id\)\+'\/bookings','POST',\{([^}]+)\}\)/,
  `await apiReq('/api/trips/'+encodeURIComponent(t.id)+'/bookings','POST',{$1,stopType:(document.querySelector('#bf [name="stopType"]')||{}).value||'directe',stopPlace:(document.querySelector('#bf [name="stopPlace"]')||{}).value||'',payMode:(document.querySelector('#bf [name="payMode"]')||{}).value||'',status:(db.user&&db.user.role==='passenger')?'pending':'confirmed'})`
);

// Havaozy ny auto-message ao amin'ny OCCUPIED_MSG_ENHANCED mba hampiditra ny seza sy toerana tapadalana/PA raha misy
if (a.includes("/* OCCUPIED_MSG_ENHANCED */")) {
  a = a.replace(
    /let defaultMsg='[^']*';/,
    `let placeInfo=(t.from||'')+' → '+(t.to||'');let defaultMsg='Miarahaba, momba ny famandrihana seza faha-'+n+' ('+placeInfo+'). Mba hamafiso azafady.'`
  );
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana ny app.js.");
