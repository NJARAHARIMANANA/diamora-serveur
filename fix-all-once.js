const fs = require("fs");
const path = require("path");

// 1. Fanamboarana tanteraka ny app.js
let app = fs.readFileSync("app.js", "utf8");

// Soloy izay $(...).forEach( rehetra ho $$(...).forEach( (na inona na inona ao anatiny)
app = app.replace(/([^$])\$\(([^;{}]+?)\)\.forEach\(/g, (_, pre, inner) => pre + "$$(" + inner + ").forEach(");
app = app.replace(/^\$\(([^;{}]+?)\)\.forEach\(/gm, (_, inner) => "$$(" + inner + ").forEach(");

// Hamarino fa tsy misy $(...).forEach tavela ao amin'ny openTrip
const stillHas = /(?<!\$)\$\([^;{}]+?\)\.forEach\(/.test(app);
console.log("Mbola misy $(...).forEach tavela:", stillHas);

fs.writeFileSync("app.js", app, "utf8");

// 2. Fanavaozana ny sw.js mba hanary cache taloha avy hatrany
if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  const stamp = "diamora-v" + Date.now();
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'" + stamp + "'");
  if (!sw.includes("/* FORCE_SW_TAKEOVER */")) {
    const takeover = `/* FORCE_SW_TAKEOVER */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
`;
    sw = takeover + "\n" + sw;
  }
  fs.writeFileSync("sw.js", sw, "utf8");
  console.log("Voavao ny sw.js miaraka amin'ny cache vaovao:", stamp);
}

// 3. Mandika mankany amin'ny www/
const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}
console.log("Vita ny fampifanarahana ao amin'ny www/.");
