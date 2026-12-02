const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
const routes = s.match(/\/api\/[a-zA-Z0-9_\/-]+/g) || [];
console.log("API routes found:", [...new Set(routes)]);
const lines = s.split(/\r?\n/);
console.log("=== Lines 25-48 ===");
for (let i = 24; i < Math.min(lines.length, 48); i++) {
  console.log((i + 1) + ": " + lines[i]);
}
