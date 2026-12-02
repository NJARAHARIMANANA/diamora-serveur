const fs = require("fs");
let s = fs.readFileSync("app.js", "utf8");
const i = s.indexOf("function modal(");
console.log("=== MODAL CODE ===");
console.log(s.slice(i, i + 900));
s = s.replace(/\$\(\s*(['"])\[data-close\]\1\s*\)\.forEach\(/g, "Array.from(d.querySelectorAll($1[data-close]$1)).forEach(");
fs.writeFileSync("app.js", s, "utf8");
console.log("=== DONE ===");
