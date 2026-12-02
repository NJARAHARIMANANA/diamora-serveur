const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const s = fs.readFileSync("server.js", "utf8");
const i1 = a.indexOf("function openTrip(");
console.log("=== openTrip ===");
console.log(i1 >= 0 ? a.slice(i1, i1 + 1800) : "Tsy hita openTrip");
const i2 = s.indexOf("/api/bookings");
console.log("=== server /api/bookings ===");
console.log(i2 >= 0 ? s.slice(Math.max(0, i2 - 120), i2 + 1200) : "Tsy hita /api/bookings");
