const fs = require("fs");
const lines = fs.readFileSync("app.js", "utf8").split(/\r?\n/);
const line = lines[165] || "";
console.log("Col 1560-1720:", line.slice(1560, 1720));
