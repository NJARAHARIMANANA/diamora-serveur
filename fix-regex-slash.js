const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

s = s
  .replace(/p\.match\(\/\^\/api\/trips\/\(\[\^\/\]\+\)\/bookings\$\/\)/g, "p.match(/^\\/api\\/trips\\/([^/]+)\\/bookings$/)")
  .replace(/p\.match\(\/\^\/api\/bookings\/\(\[\^\/\]\+\)\$\/\)/g, "p.match(/^\\/api\\/bookings\\/([^/]+)$/)")
  .replace(/p\.match\(\/\^\/api\/parcels\/\(\[\^\/\]\+\)\$\/\)/g, "p.match(/^\\/api\\/parcels\\/([^/]+)$/)");

fs.writeFileSync("server.js", s, "utf8");
console.log("Voahitsy ny regex routes ao amin'ny server.js.");
