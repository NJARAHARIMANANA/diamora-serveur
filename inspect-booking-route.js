const fs = require("fs");
const srv = fs.readFileSync("server.js", "utf8");
const idx = srv.indexOf("/bookings");
console.log("server.js /bookings index:", idx);
if (idx >= 0) {
  console.log(srv.slice(Math.max(0, idx - 300), idx + 900));
}
