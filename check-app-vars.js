const fs = require("fs");
const s = fs.readFileSync("app.js", "utf8");
for (const k of ["selecting", "bookingForm", "occupied", "openTrip", "apiReq", "db", "modal", "save", "render"]) {
  const idx = s.indexOf(k);
  console.log(k, "-> index:", idx);
}
