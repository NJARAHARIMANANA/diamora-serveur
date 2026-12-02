const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const s = fs.readFileSync("server.js", "utf8");

const i1 = a.indexOf("function openTrip(");
console.log("=== openTrip (4500 chars) ===");
console.log(i1 >= 0 ? a.slice(i1, i1 + 4500) : "Tsy hita");

const routes = s.match(/if\(req\.method===['"][A-Z]+['"]&&p[^\n{]+/g) || [];
console.log("=== server routes ===");
console.log(routes.join("\n"));
