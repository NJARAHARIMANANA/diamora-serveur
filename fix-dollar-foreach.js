const fs = require("fs");
let app = fs.readFileSync("app.js", "utf8");

app = app.split("$('[data-occupied]').forEach(").join("$$('[data-occupied]').forEach(");
app = app.split('$("[data-occupied]').forEach(').join('$$("[data-occupied]').forEach(');

// Arovy koa raha misy $('[data-seat]') na $(...).forEach hafa ao amin'ny openTrip
app = app.replace(/\$\(([^()]+)\)\.forEach\(/g, function (_, inner) {
  return "$$(" + inner + ").forEach(";
});

fs.writeFileSync("app.js", app, "utf8");
const check = fs.readFileSync("app.js", "utf8");
console.log("Mbola misy $('[data-occupied]').forEach:", check.includes("$('[data-occupied]').forEach("));
console.log("Efa misy $$('[data-occupied]').forEach:", check.includes("$$('[data-occupied]').forEach("));
