const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

// Esory ny `async` tafiditra diso teo amin'ny `find(async a =>`
s = s.replace(/\.find\(\s*async\s+a\s*=>/g, ".find(a =>");

// Zahao raha misy `http.createServer((req,res)=>{` na `let p=`
const lines = s.split(/\r?\n/);
console.log("Total lines:", lines.length);
lines.forEach((l, idx) => {
  if (l.includes("createServer") || l.includes("let p") || l.includes("const p") || l.includes("try{") || l.includes("try {")) {
    console.log((idx + 1) + ": " + l.slice(0, 140));
  }
});

fs.writeFileSync("server.js", s, "utf8");
