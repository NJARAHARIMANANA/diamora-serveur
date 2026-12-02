const fs = require("fs");
const lines = fs.readFileSync("app.js", "utf8").split(/\r?\n/);
console.log("--- Line 76 area ---");
for (let i = 73; i <= 82 && i < lines.length; i++) console.log((i + 1) + ": " + lines[i]);
console.log("--- Line 149 area ---");
for (let i = 146; i <= 156 && i < lines.length; i++) console.log((i + 1) + ": " + lines[i].slice(0, 240));
