const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
for (const r of ["/api/trips", "/api/public-config", "/api/parcels", "/api/me", "/api/login"]) {
  console.log(r, "-> exists:", s.includes(r));
}
