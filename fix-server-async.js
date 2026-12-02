const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

// Raha misy `http.createServer((req,res)=>{` tsy misy `async`, amboary ho `http.createServer(async(req,res)=>{`
s = s.replace(
  /http\.createServer\(\s*\(\s*req\s*,\s*res\s*\)\s*=>\s*\{/g,
  "http.createServer(async(req,res)=>{"
);

// Raha misy `function handleRequest(req,res){` tsy misy `async`, amboary ho `async function handleRequest(req,res){`
s = s.replace(
  /(^|\n)\s*function\s+([a-zA-Z0-9_]+)\s*\(\s*req\s*,\s*res\s*\)\s*\{/g,
  "$1async function $2(req,res){"
);

fs.writeFileSync("server.js", s, "utf8");
console.log("Voavaha ny async ao amin'ny server.js.");
