const fs = require("fs");
const a = fs.readFileSync("app.js", "utf8");
const i = a.indexOf("function bindModalSeats");
console.log(i >= 0 ? a.slice(i, i + 900) : "Tsy hita bindModalSeats");
