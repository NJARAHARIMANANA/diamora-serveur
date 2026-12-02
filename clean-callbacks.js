const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");
s = s.replace(/\.(find|filter|map|some|every|forEach)\(\s*async\s+/g, ".$1(");
fs.writeFileSync("server.js", s, "utf8");
