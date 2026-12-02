const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
const a = fs.readFileSync("app.js", "utf8");

console.log("=== SERVER: ownTrip & safeTrip & routes ===");
console.log(s.slice(0, 4500));

console.log("\n=== APP: mineTrips .. home ===");
const iMine = a.indexOf("function mineTrips");
if (iMine >= 0) console.log(a.slice(iMine, iMine + 2600));
