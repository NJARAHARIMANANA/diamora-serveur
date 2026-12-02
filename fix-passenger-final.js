const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Amboary ilay antso seatgrid(...) nisy syntax error
a = a.replace(
  /seatgrid\(t,[^)]*?\)/g,
  "seatgrid(t,!['guichet','passenger'].includes(r),staff)"
);

// 2. Ao amin'ny openTrip: rehefa manindry seza malalaka ny passenger na guichet, sokafy ny bookingForm
const openIdx = a.indexOf("function openTrip(");
if (openIdx >= 0) {
  const afterOpen = a.indexOf("\nfunction ", openIdx + 10);
  const endPos = afterOpen >= 0 ? afterOpen : a.length;
  let block = a.slice(openIdx, endPos);
  if (!block.includes("bindModalSeats(t,d)")) {
    block = block.replace("bindModalSeats(t)", "bindModalSeats(t,d)");
  }
  if (!block.includes("[data-seat]")) {
    block = block.replace(
      /if\(can\)\{([^}]+)\}/,
      "if(['guichet','passenger'].includes(r)){bindModalSeats(t,d);Array.from(document.querySelectorAll('#modal [data-seat]')).forEach(el=>{el.onclick=()=>{let n=+el.dataset.seat;if(selecting.includes(n))selecting=selecting.filter(x=>x!==n);else selecting.push(n);selecting.sort((x,y)=>x-y);bookingForm(t,d)}})}if(staff){$$('[data-occupied]').forEach(b=>b.onclick=()=>occupied(+b.dataset.occupied,t.id))}"
    );
  }
  a = a.slice(0, openIdx) + block + a.slice(endPos);
}

// 3. Rehefa manindry "Hamafiso" ao amin'ny bookingForm: tahirizo ao amin'ny t.bookings + save() mba hiasa na remote na local
const hasApiBookings = fs.readFileSync("server.js", "utf8").includes("'/api/bookings'");
if (!hasApiBookings) {
  a = a.replace(
    /if\(db\.user&&db\.user\.remote\)\{[\s\S]*?else\{([\s\S]*?)\}/,
    "$1"
  );
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana ny syntax sy ny famandrihan'ny mpandeha.");
