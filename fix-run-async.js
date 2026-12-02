const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

s = s.replace(
  /(^|\n)\s*function\s+run\s*\(/,
  "$1async function run("
);

fs.writeFileSync("server.js", s, "utf8");
console.log("Voavaha ny async function run ao amin'ny server.js.");
