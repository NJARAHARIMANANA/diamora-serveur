const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
const lines = s.split(/\r?\n/);
lines.forEach((l, i) => {
  if (l.includes("/api/") || l.includes("handleApi") || l.includes("serveStatic")) {
    console.log((i + 1) + ": " + l.slice(0, 160));
  }
});
