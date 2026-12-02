const fs = require("fs");

// --- A. server.js: Avelao ny passenger hamorona booking 'pending' ---
let s = fs.readFileSync("server.js", "utf8");
s = s.replace(
  /if\(u\.role!=='guichet'\)return send\(res,403,\{error:'Guichetier ihany[^']*'\}\);/g,
  (m, offset, str) => {
    const around = str.slice(Math.max(0, offset - 120), offset + 60);
    if (around.includes("/api/bookings") && around.includes("POST")) {
      return "if(!['guichet','passenger'].includes(u.role))return send(res,403,{error:'Tsy mahazo alalana.'});";
    }
    return m;
  }
);
s = s.replace(
  "status:'confirmed'",
  "status:(u.role==='passenger'?'pending':(v.status||'confirmed'))"
);
fs.writeFileSync("server.js", s, "utf8");

// --- B. app.js: Mpandeha afaka manindry seza + mandefa booking any amin'ny server ---
let a = fs.readFileSync("app.js", "utf8");

// 1. Ataovy azo tsindriana ny seza ho an'ny passenger ao amin'ny openTrip (read = false rehefa passenger na guichet)
a = a.replace(/seatgrid\(t,\s*r!=='guichet'/g, "seatgrid(t,!['guichet','passenger'].includes(r)");
a = a.replace(/seatgrid\(t,\s*true/g, "seatgrid(t,!['guichet','passenger'].includes(r)");

// 2. Ampifandraiso ny .seat.free[data-seat] ao anatin'ny openTrip mba hanokatra bookingForm ho an'ny passenger koa
const clickBind = `
  Array.from(document.querySelectorAll('#modal .seat.free[data-seat], .seat.free[data-seat]')).forEach(el=>{
    el.onclick=()=>{
      let n=+el.dataset.seat;
      selecting=[n];
      bookingForm(t,d);
    };
  });
`;
if (!a.includes("selecting=[n];\n      bookingForm(t,d);")) {
  a = a.replace("bindModalSeats(t,d);", clickBind + "\n  bindModalSeats(t,d);");
}

// 3. Rehefa manindry "Hamafiso" ao amin'ny bookingForm: alefaso any amin'ny API /api/bookings raha remote
const oldPush = `t.bookings=t.bookings||[];
    t.bookings.push({
      id:'B-'+Date.now()+'-'+Math.floor(Math.random()*900+100),
      name,phone:phoneValue,seat:finalSeats,count:finalSeats.length,
      stopType,unitFare,totalAmount,payMode,paid:paidVal,
      cin:String(f.get('cin')||'').trim(),address:String(f.get('address')||'').trim(),
      bookedBy:(db.user&&db.user.role==='guichet')?db.user.name:'',
      status:statusVal,createdAt:new Date().toISOString()
    });
    save();`;

const newPush = `const newBookingPayload={
      tripId:t.id,
      name,phone:phoneValue,seat:finalSeats,count:finalSeats.length,
      stopType,unitFare,totalAmount,payMode,paid:paidVal,
      cin:String(f.get('cin')||'').trim(),address:String(f.get('address')||'').trim(),
      bookedBy:(db.user&&db.user.role==='guichet')?db.user.name:'',
      status:statusVal
    };
    if(db.user&&db.user.remote){
      try{
        await apiReq('/api/bookings','POST',newBookingPayload);
        await syncRemote();
      }catch(err){return toast(err.message);}
    }else{
      t.bookings=t.bookings||[];
      t.bookings.push({...newBookingPayload,id:'B-'+Date.now()+'-'+Math.floor(Math.random()*900+100),createdAt:new Date().toISOString()});
      save();
    }`;

if (a.includes("t.bookings=t.bookings||[];")) {
  a = a.replace(oldPush, newPush);
}

// 4. Rehefa manindry "Hankatoa fidirana" ny guichetier ao amin'ny occupied(): havaozy any amin'ny API koa raha remote
a = a.replace(
  "b.status='confirmed';db.notifications=db.notifications||[];",
  "if(db.user&&db.user.remote){try{await apiReq('/api/bookings/'+encodeURIComponent(b.id),'PATCH',{status:'confirmed'});await syncRemote()}catch(e){return toast(e.message)}}b.status='confirmed';db.notifications=db.notifications||[];"
);

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana ny famandrihan'ny mpandeha.");
