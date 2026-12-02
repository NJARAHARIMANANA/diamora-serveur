const fs = require("fs");
const lines = fs.readFileSync("server.js", "utf8").split(/\r?\n/);
for (let i = 0; i < Math.min(lines.length, 32); i++) {
  console.log((i + 1) + ": " + lines[i]);
}
