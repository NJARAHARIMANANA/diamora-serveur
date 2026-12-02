const fs = require("fs");
const path = require("path");

let app = fs.readFileSync("app.js", "utf8");
app = app.replace(/\/\* DIAMORA_PICK_EXTRA_ONLY_NO_NEW_SHEET_V13 \*\/[\s\S]*$/m, "").trim();

const v13 = `
/* DIAMORA_PICK_EXTRA_ONLY_NO_NEW_SHEET_V13 */
(function () {
...
})();
`;

app = app + "\n" + v13;
fs.writeFileSync("app.js", app, "utf8");

if (fs.existsSync("sw.js")) {
  let sw = fs.readFileSync("sw.js", "utf8");
  sw = sw.replace(/(['"])diamora[^'"]*\1/gi, "'diamora-v" + Date.now() + "'");
  fs.writeFileSync("sw.js", sw, "utf8");
}

const wwwDir = path.join(process.cwd(), "www");
fs.mkdirSync(wwwDir, { recursive: true });
for (const f of ["index.html", "app.js", "styles.css", "sw.js", "manifest.json"]) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}
console.log("Voapetraka ny V13: mifidy ny seza ambiny fotsiny rehefa avy nanindry OK (tsy mamorona fiche vaovao).");
