const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const i = a.indexOf("function openPendingDrivers");
console.log("=== openPendingDrivers ===");
console.log(i >= 0 ? a.slice(i, i + 2500) : "Tsy hita openPendingDrivers");

const sIdx = a.indexOf("async function syncRemote");
console.log("=== syncRemote ===");
console.log(sIdx >= 0 ? a.slice(sIdx, sIdx + 1200) : "Tsy hita syncRemote");
