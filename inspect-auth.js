const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
const a = fs.readFileSync("app.js", "utf8");
const ad = fs.existsSync("admin.js") ? fs.readFileSync("admin.js", "utf8") : "";

const iSafe = s.indexOf("function safeTrip");
if (iSafe >= 0) console.log("=== SERVER safeTrip & around ===", "\n", s.slice(iSafe, iSafe + 2200));

console.log("\n=== SERVER matches (pending|approve|verify|register) ===");
for (const m of s.matchAll(/.{0,120}(pending|approve|verify|register).{0,160}/gi)) {
  console.log(m[0]);
  console.log("---");
}

console.log("\n=== APP register & login ===");
const iReg = a.indexOf("function register");
if (iReg >= 0) console.log(a.slice(iReg, iReg + 1200));
