const fs = require("fs");

// 1. Manadio mojibake amin'ny fichier rehetra
const files = ["app.js", "server.js", "admin.js", "admin.html", "index.html"];
const mojibakePairs = [
  ["â†’", "→"],
  ["Â·", "·"],
  ["Ã—", "×"],
  ["â€¦", "…"],
  ["â€“", "–"],
  ["â€”", "—"],
  ["â€™", "’"],
  ["â€˜", "‘"],
  ["â€œ", "“"],
  ["â€", "”"],
  ["ðŸ‘‹", "👋"],
  ["ðŸ'‹", "👋"],
  ["â„¢", "™"],
  ["âŒ,", ""],
  ["â‚„", ""],
  ["Ã©", "é"],
  ["Ã¨", "è"],
  ["Ãª", "ê"],
  ["Ã ", "à"],
  ["Ã´", "ô"],
  ["Ã§", "ç"]
];

for (const f of files) {
  if (!fs.existsSync(f)) continue;
  let txt = fs.readFileSync(f, "utf8");
  for (const [bad, good] of mojibakePairs) {
    txt = txt.split(bad).join(good);
  }
  fs.writeFileSync(f, txt, "utf8");
}

// 2. Fanovana ao amin'ny server.js: Admin tsy manankatoa chauffeur; Guichetier manankatoa chauffeur
let s = fs.readFileSync("server.js", "utf8");

s = s.replace(
  "accounts:db.accounts.filter(a=>['guichet','driver','parcelDriver'].includes(a.role)&&!a.approved)",
  "accounts:db.accounts.filter(a=>a.role==='guichet'&&!a.approved)"
);

s = s.replace(
  "if(!['guichet','driver','parcelDriver'].includes(a.role))return send(res,400,{error:'Kaonty mpiasa ihany no mila fankatoavan’ny Admin.'});",
  "if(a.role!=='guichet')return send(res,400,{error:'Kaonty guichetier ihany no ankatoavin’ny Admin. Ny kaonty chauffeur dia ny Guichetier no manamarina azy.'});"
);

// Manova ownTrip sy safeTrip mba ho anarana/fiaran'ny chauffeur ihany
s = s.replace(
  "function ownTrip(db,u,t){return t&&t.coop===u.coop&&(['guichet'].includes(u.role)||(u.vehicle&&t.vehicle===u.vehicle))}",
  "function ownTrip(db,u,t){if(!t||t.coop!==u.coop)return false;if(u.role==='guichet')return true;if(u.role==='driver'||u.role==='parcelDriver'){return (!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle)}return false}"
);

s = s.replace(
  "else if(u.role==='driver'||u.role==='parcelDriver')x.bookings=x.bookings.filter(b=>b.status==='confirmed').map(b=>({name:b.name,seat:b.seat,count:b.count,paid:b.paid,status:b.status}));",
  "else if(u.role==='driver'||u.role==='parcelDriver'){let mine=(!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle);x.bookings=mine?x.bookings.filter(b=>b.status==='confirmed').map(b=>({name:b.name,seat:b.seat,count:b.count,paid:b.paid,status:b.status})):[]}"
);

// Manampy route ho an'ny guichetier hankatoavana kaonty chauffeur
const guichetRoutes = `
if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){let u=auth(req);if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany.'});let db=load();return send(res,200,{accounts:db.accounts.filter(a=>['driver','parcelDriver'].includes(a.role)&&a.coop===u.coop&&!a.approved).map(publicUser)})}
if(req.method==='POST'&&p==='/api/guichet/approve-driver'){let u=auth(req);if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no manamarina kaonty chauffeur.'});let v=await body(req),db=load(),ph=phone(v.phone),a=db.accounts.find(x=>x.phone===ph);if(!a)return send(res,404,{error:'Tsy hita ny kaonty.'});if(!['driver','parcelDriver'].includes(a.role))return send(res,400,{error:'Kaonty chauffeur ihany no ankatoavin’ny guichetier.'});if(a.coop!==u.coop)return send(res,403,{error:'Tsy mitovy koperativa.'});a.approved=true;a.trialUntil=a.trialUntil||new Date(Date.now()+90*86400000).toISOString();audit(db,u,'driver_approved',a.id);save(db);return send(res,200,{ok:true,account:publicUser(a)})}
`;

if (!s.includes("/api/guichet/approve-driver")) {
  s = s.replace(
    "if(req.method==='POST'&&p==='/api/admin/approve-account'){",
    guichetRoutes + "\nif(req.method==='POST'&&p==='/api/admin/approve-account'){"
  );
}

fs.writeFileSync("server.js", s, "utf8");

// 3. Fanovana ao amin'ny app.js: mineTrips sy dashStats ho an'ny chauffeur
let a = fs.readFileSync("app.js", "utf8");
a = a.replace(
  "function mineTrips(){if(db.user.role==='driver')return db.trips.filter(t=>t.vehicle===db.user.vehicle&&t.kind!=='parcel');if(db.user.role==='parcelDriver')return db.trips.filter(t=>t.vehicle===db.user.vehicle&&t.kind==='parcel');return db.trips}",
  "function mineTrips(){let match=t=>(!db.user.vehicle||t.vehicle===db.user.vehicle)&&(!t.driver||t.driver===db.user.name);if(db.user.role==='driver')return db.trips.filter(t=>match(t)&&t.kind!=='parcel');if(db.user.role==='parcelDriver')return db.trips.filter(t=>match(t)&&t.kind==='parcel');return db.trips}"
);

a = a.replace(
  "return stat('Dia manaraka',mineTrips().length,'Mifandray amin’ny fiaranao')+stat('Mpandeha',mineTrips().reduce((a,t)=>a+t.bookings.length,0),'Voamarina')+stat('Colis',db.parcels.length,'Satan’ny entana')",
  "return stat('Dia manaraka',mineTrips().length,'Mifandray amin’ny anaranao sy fiaranao')+stat('Mpandeha',mineTrips().reduce((a,t)=>a+(t.bookings||[]).filter(b=>b.status==='confirmed').reduce((s,b)=>s+(+b.count||1),0),0),'Voamarina')+stat('Colis',db.parcels.filter(p=>!db.user.vehicle||p.vehicle===db.user.vehicle).length,'Satan’ny entana')"
);

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanovana server.js sy app.js.");
