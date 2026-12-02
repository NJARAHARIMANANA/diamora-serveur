const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Mpandeha ('passenger') afaka manindry seza malalaka ao amin'ny openTrip
a = a.replace("seatgrid(t,!can,staff)", "seatgrid(t,!['guichet','passenger'].includes(r),staff)");
a = a.replace(
  "if(can){bindModalSeats(t);$$('[data-occupied]').forEach(b=>b.onclick=()=>occupied(+b.dataset.occupied,t.id))}",
  "if(['guichet','passenger'].includes(r)){bindModalSeats(t);Array.from(document.querySelectorAll('#modal [data-seat]')).forEach(el=>{el.onclick=()=>{let n=+el.dataset.seat;if(selecting.includes(n))selecting=selecting.filter(x=>x!==n);else selecting.push(n);selecting.sort((x,y)=>x-y);bookingForm(t)}})}if(staff){$$('[data-occupied]').forEach(b=>b.onclick=()=>occupied(+b.dataset.occupied,t.id))}"
);

// 2. Rehefa manao bookingForm ny mpandeha ('passenger'), dia 'pending' aloha ny status
a = a.replace(
  "let isPassenger=db.user&&db.user.role==='passenger';",
  "let isPassenger=db.user&&db.user.role==='passenger';let statusVal=isPassenger?'pending':'confirmed';"
);

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanovana madio.");
