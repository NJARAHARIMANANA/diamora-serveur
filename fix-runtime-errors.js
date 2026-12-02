const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");

// 1. Farito ny emptyRemoteDb raha tsy mbola misy
if (!/\bemptyRemoteDb\b/.test(app) || app.indexOf("emptyRemoteDb") === app.lastIndexOf("emptyRemoteDb")) {
  const defEmpty = `if (typeof window.emptyRemoteDb === "undefined") {
  window.emptyRemoteDb = function emptyRemoteDb() {
    return { trips: [], parcels: [], accounts: [], licenseRequests: [], settings: {} };
  };
  var emptyRemoteDb = window.emptyRemoteDb;
}\n`;
  app = defEmpty + app;
}

// 2. Soloy ny $(...).forEach( rehetra ho $$(...).forEach( (anisan'izany ny ao amin'ny modal())
app = app.replace(/([^$])\$\(([^;{}()]+(?:\([^()]*\))?)\)\.forEach\(/g, (_, pre, inner) => pre + "$$(" + inner + ").forEach(");
app = app.replace(/^\$\(([^;{}()]+(?:\([^()]*\))?)\)\.forEach\(/gm, (_, inner) => "$$(" + inner + ").forEach(");

// 3. Havaozy ny cache version ao amin'ny sw.js mba tsy haka rakitra taloha intsony
if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  const ver = "diamora-v" + Date.now();
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'" + ver + "'");
  fs.writeFileSync("sw.js", sw, "utf8");
}

fs.writeFileSync("app.js", app, "utf8");

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}

console.log("Voahitsy ny emptyRemoteDb sy $(...).forEach ary voavao ny www/.");
