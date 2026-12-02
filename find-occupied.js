const fs = require("fs");
const lines = fs.readFileSync("app.js", "utf8").split(/\r?\n/);
lines.forEach((line, idx) => {
  if (line.includes("occupied")) {
    const start = Math.max(0, idx - 3);
    const end = Math.min(lines.length, idx + 8);
    console.log("--- Line " + (idx + 1) + " ---");
    for (let i = start; i < end; i++) {
      console.log((i + 1) + ": " + lines[i]);
    }
  }
});
