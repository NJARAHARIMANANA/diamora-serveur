const fs = require("fs");
const lines = fs.readFileSync("app.js", "utf8").split(/\r?\n/);
for (let i = 239; i < Math.min(lines.length, 255); i++) {
  console.log((i + 1) + ": " + lines[i]);
}
