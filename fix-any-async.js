const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");
const lines = s.split(/\r?\n/);

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("await body(req)")) {
    for (let j = i; j >= Math.max(0, i - 15); j--) {
      if (lines[j].includes("function ") && !lines[j].includes("async function ")) {
        lines[j] = lines[j].replace(/\bfunction\b/, "async function");
        break;
      }
      if (lines[j].includes("=>") && !lines[j].includes("async")) {
        lines[j] = lines[j].replace(/(\([^)]*\)|[a-zA-Z0-9_]+)\s*=>/, "async $1 =>");
        break;
      }
    }
  }
}

fs.writeFileSync("server.js", lines.join("\n"), "utf8");
console.log("Voahitsy ny async ao amin'ny server.js.");
