const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");
console.log("Halavan'ny app.js:", a.length);
console.log("Misy function newTrip ve:", a.includes("function newTrip("));
console.log("Misy function bookingForm ve:", a.includes("function bookingForm("));
