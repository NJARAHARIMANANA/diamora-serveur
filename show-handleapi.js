const fs = require("fs");
const lines = fs.readFileSync("server.js", "utf8").split(/\r?\n/);
for (let i = 49; i < lines.length; i++) {
  console.log((i + 1) + ": " + lines[i]);
}
