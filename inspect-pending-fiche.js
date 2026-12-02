const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const s = fs.readFileSync("server.js", "utf8");

console.log("=== app.js: pending / occupied / bookingForm ===");
const aLines = a.match(/[^\n]*(?:pending|occupied|bookingForm|seatCell|occupiedMap)[^\n]*/g) || [];
console.log(aLines.slice(0, 30).join("\n"));

console.log("=== server.js: bookings / pending / confirmed ===");
const sLines = s.match(/[^\n]*(?:bookings|pending|confirmed|safeTrip)[^\n]*/g) || [];
console.log(sLines.slice(0, 25).join("\n"));
