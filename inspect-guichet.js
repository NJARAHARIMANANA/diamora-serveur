const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const s = fs.readFileSync("server.js", "utf8");

for (const fn of ["function newTrip", "function bookingForm", "function openTrip", "function action"]) {
  const i = a.indexOf(fn);
  console.log("=== APP:", fn, "===");
  if (i >= 0) console.log(a.slice(i, i + 1100));
}

const iReg = s.indexOf("if(req.method==='POST'&&p==='/api/register')");
console.log("=== SERVER: /api/register ===");
if (iReg >= 0) console.log(s.slice(iReg, iReg + 1100));
