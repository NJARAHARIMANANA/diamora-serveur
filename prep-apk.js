const fs = require("fs");
const path = require("path");

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });

for (const f of ["index.html", "app.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) {
    fs.copyFileSync(f, path.join(wwwDir, f));
    console.log("Nadika tao amin'ny www/:", f);
  }
}

const capConfig = {
  appId: "mg.diamora.app",
  appName: "DiaMora",
  webDir: "www",
  server: {
    url: "http://127.0.0.1:8080",
    cleartext: true
  }
};
fs.writeFileSync("capacitor.config.json", JSON.stringify(capConfig, null, 2), "utf8");
console.log("Voasoratra ny capacitor.config.json.");
