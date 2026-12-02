const fs = require("fs");
const s = fs.readFileSync("server.js", "utf8");
const a = fs.readFileSync("app.js", "utf8");

console.log("=== server: pending-drivers / driver ===");
const sMatches = s.match(/[^\n]*(?:pending-drivers|approve-driver|driver)[^\n]*/g) || [];
console.log(sMatches.slice(0, 25).join("\n"));

console.log("=== app: pending-drivers / driver ===");
const aMatches = a.match(/[^\n]*(?:pending-drivers|approve-driver|Chauffeur|driver)[^\n]*/g) || [];
console.log(aMatches.slice(0, 25).join("\n"));
