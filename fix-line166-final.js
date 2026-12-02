const fs = require("fs");
let app = fs.readFileSync("app.js", "utf8");
const lines = app.split(/\r?\n/);
const targetLine = lines[165] || "";

const matches = [...targetLine.matchAll(/(\$+)\(([^()]*)\)\.forEach\(/g)];
console.log("Hita tao amin'ny andalana 166:", matches.map(m => m[0]));

// Soloy izay $(...).forEach( tsy misy $$ ho $$(...).forEach(
let fixedLine = targetLine.replace(/(?<!\$)\$\(([^()]*)\)\.forEach\(/g, (_, args) => "$$(" + args + ").forEach(");

// Raha mbola misy $(...).forEach na .forEach amin'ny zavatra mety ho null ao amin'io andalana io
lines[165] = fixedLine;
app = lines.join("\n");

// Raha mbola misy $('[data-occupied]').forEach na mitovy amin'izany na aiza na aiza ao amin'ny app.js
app = app.replace(/(?<!\$)\$\((['"][^'"]*['"])\)\.forEach\(/g, (_, sel) => "$$(" + sel + ").forEach(");

fs.writeFileSync("app.js", app, "utf8");
console.log("Voahitsy ny andalana 166 ary voatahiry ny app.js.");
