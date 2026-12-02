const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// Manolo na aiza na aiza ao amin'ny app.js ny `.find(b=>` na `.find(b =>` na `.find((b)=>` izay mampiasa `.seat`
a = a.replace(/\.find\(\s*\(?\s*b\s*\)?\s*=>\s*\(([^)]*\.seat[^)]*)\)\)/g, (m, cond) => {
  return ".find(bk=>(" + cond.replace(/\bb\b/g, "bk") + "))";
});
a = a.replace(/\.find\(\s*\(?\s*b\s*\)?\s*=>\s*([^)]*\.seat[^)]*)\)/g, (m, cond) => {
  return ".find(bk=>" + cond.replace(/\bb\b/g, "bk") + ")";
});

// Raha mbola misy `occupied` ao amin'ny andalana 247 izay mampiasa `b` ao anatiny, dia soloina `bk` ny ao anatin'ny callback
const lines = a.split(/\r?\n/);
if (lines[246]) {
  lines[246] = lines[246].replace(/find\(\s*\(?\s*b\s*\)?\s*=>\s*([^)]+)\)/g, (m, expr) => {
    return "find(bk=>" + expr.replace(/\bb\b/g, "bk") + ")";
  });
}
a = lines.join("\n");

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana ny andalana 247 / occupied.");
