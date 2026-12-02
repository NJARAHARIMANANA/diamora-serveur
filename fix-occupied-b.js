const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// Manala ny fifandonan'ny anarana `b` ao anatin'ny occupied(...)
a = a.replace(
  /function occupied\(([^\)]*)\)\{([\s\S]*?)\nfunction /,
  (match, args, body) => {
    let fixedBody = body.replace(/\.find\(b=>/g, ".find(bk=>").replace(/\(b\.seat\|\|\[\]\)/g, "(bk.seat||[])");
    return `function occupied(${args}){${fixedBody}\nfunction `;
  }
);

fs.writeFileSync("app.js", a, "utf8");
console.log("Voavaha ny ReferenceError 'b' ao amin'ny occupied.");
