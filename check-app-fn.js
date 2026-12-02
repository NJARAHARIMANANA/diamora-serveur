const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
for (const k of ["newTrip", "function occupied", "function bookingForm", "function seatgrid", "function seatCell", "function openTrip"]) {
  const idx = a.indexOf(k);
  console.log("=== " + k + " (idx=" + idx + ") ===");
  if (idx >= 0) console.log(a.slice(Math.max(0, idx - 60), idx + 240));
}
