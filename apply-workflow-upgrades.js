const fs = require("fs");

// 1. Fanavaozana ny server.js: fanohanana customFare, tapadalana, PA, notification confirmation, versementSent / settled
if (fs.existsSync("server.js")) {
  let srv = fs.readFileSync("server.js", "utf8");

  // Tahirizo ny customFare sy payMode='PA' rehefa mamorona booking
  if (!srv.includes("customFare")) {
    srv = srv.replace(
      "payMode:String(v.payMode||'').slice(0,30)",
      "payMode:String(v.payMode||'').slice(0,30),customFare:(v.customFare!==undefined&&v.customFare!==''?Math.max(0,+v.customFare):null)"
    );
  }

  // Rehefa manao PATCH /api/bookings/:id -> confirmed, asiana flag confirmedNotified ho an'ny mpandeha
  if (!srv.includes("b.confirmedNotified")) {
    srv = srv.replace(
      "else if(v.status==='confirmed'){b.status='confirmed';b.confirmedAt=new Date().toISOString()}",
      "else if(v.status==='confirmed'){b.status='confirmed';b.confirmedAt=new Date().toISOString();b.confirmedNotified=true}"
    );
  }

  // Route manokana hanamarika fa "Vita ny versement" (lasa any amin'ny chauffeur)
  if (!srv.includes("/versement")) {
    const versementRoute = `
    let versementRoute=p.match(/^\\/api\\/trips\\/([^/]+)\\/versement$/);
    if(req.method==='POST'&&versementRoute){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let t=(db.trips||[]).find(x=>x.id===versementRoute[1]);
      if(!t)return send(res,404,{error:'Tsy hita ity dia ity.'});
      if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});
      if(u.role!=='guichet'||!ownTrip(db,u,t))return send(res,403,{error:'Guichetier ihany no manamarika ny versement.'});
      t.versementDone=true;t.versementAt=new Date().toISOString();t.sentToDriver=true;t.status='completed';
      audit(db,u,'versement_completed',t.id);save(db);
      return send(res,200,{trip:safeTrip(t,u)});
    }`;
    const anchor = "return send(res,404,{error:'Tsy misy io lalana io.'});";
    if (srv.includes(anchor)) {
      srv = srv.replace(anchor, versementRoute + "\n    " + anchor);
    }
  }

  fs.writeFileSync("server.js", srv, "utf8");
  console.log("Voavao ny server.js.");
}

// 2. Fanampiana helper ao amin'ny app.js ho an'ny message automatique (20 min alohan'ny fandehana)
if (fs.existsSync("app.js")) {
  let app = fs.readFileSync("app.js", "utf8");
  if (!app.includes("buildAutoCheckMessage")) {
    const helper = `
/* DIAMORA_WORKFLOW_HELPERS */
function computeCheckTime20MinBefore(tripTimeStr) {
  if (!tripTimeStr || !/^\\d{1,2}:\\d{2}$/.test(String(tripTimeStr).trim())) {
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
`;
    app = helper + "\n" + app;
    fs.writeFileSync("app.js", app, "utf8");
    console.log("Voampiana ny helper message automatique ao amin'ny app.js.");
  }
}
