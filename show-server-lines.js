const fs = require("fs");
const lines = fs.readFileSync("server.js", "utf8").split(/\r?\n/);
const start = Math.max(0, 20);
const end = Math.min(lines.length, 45);
for (let i = start; i < end; i++) {
  console.log((i + 1) + ": " + lines[i]);
}
