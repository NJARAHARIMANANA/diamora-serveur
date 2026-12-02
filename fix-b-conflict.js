const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// Manolo `.find(b=>` na `.find((b)=>` na `.find(b =>` ao anatin'ny manodidina ny `occupied`
a = a.replace(/\.find\(\s*\(?b\)?\s*=>\s*([^)]*\.seat[^\)]*)\)/g, (m, inner) => {
  return ".find(bk=>" + inner.replace(/\bb\b/g, "bk") + ")";
});

// Raha mbola misy `let b=` ao aorian'ny `.find(bk=>...)` ao anatin'ny block iray, soloina `bk` ny reference ao anatiny raha mifandona
a = a.replace(/(\.find\(bk=>[^\)]+\))([\s\S]{0,600}?)let\s+b\s*=/g, (m, finder, middle) => {
  return finder + middle.replace(/\bb\./g, "bk.") + "let b=";
});

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanadiovana ny fifandonan'ny 'b'.");
