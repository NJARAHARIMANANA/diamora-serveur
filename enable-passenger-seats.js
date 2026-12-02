const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// Manova izay antso seatgrid(t, !can, ...) na seatgrid(t, !staff, ...) ho mamela ny passenger sy guichet
a = a.replace(/seatgrid\(t,\s*!can/g, "seatgrid(t,!['guichet','passenger'].includes(r)");
a = a.replace(/seatgrid\(t,\s*!staff/g, "seatgrid(t,!['guichet','passenger'].includes(r)");

// Raha mbola misy `seatgrid(t,` ao anatin'ny openTrip izay manana paramètre faharoa `true` na `!can`
const openIdx = a.indexOf("function openTrip(");
if (openIdx >= 0) {
  const afterOpen = a.indexOf("\nfunction ", openIdx + 10);
  const endPos = afterOpen >= 0 ? afterOpen : a.length;
  let block = a.slice(openIdx, endPos);
  block = block.replace(/seatgrid\(t,\s*([^,]+),/g, (m, p2) => {
    if (p2.trim() === "false") return m;
    return "seatgrid(t,!['guichet','passenger'].includes(r),";
  });
  a = a.slice(0, openIdx) + block + a.slice(endPos);
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanokafana ny seza ho an'ny mpandeha.");
