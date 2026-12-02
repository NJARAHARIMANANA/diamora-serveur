const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Avereno ho madio ny fanambarana fonction seatgrid(t,read,showNames)
a = a.replace(
  /function seatgrid\([^\)]*\)\{/,
  "function seatgrid(t,read,showNames){"
);

// 2. Hamarino fa ao amin'ny openTrip dia azo tsindriana ny seza ho an'ny guichet sy passenger
const openIdx = a.indexOf("function openTrip(");
if (openIdx >= 0) {
  const afterOpen = a.indexOf("\nfunction ", openIdx + 10);
  const endPos = afterOpen >= 0 ? afterOpen : a.length;
  let block = a.slice(openIdx, endPos);
  block = block.replace(
    /seatgrid\(t,\s*!can\s*,\s*staff\)/g,
    "seatgrid(t,!['guichet','passenger'].includes(r),staff)"
  );
  a = a.slice(0, openIdx) + block + a.slice(endPos);
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Voavaha ny syntax an'ny seatgrid.");
