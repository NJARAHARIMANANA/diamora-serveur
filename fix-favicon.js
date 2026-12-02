const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");
if (!s.includes("/favicon.ico")) {
  s = s.replace(
    "if(req.method==='GET'&&p==='/'){",
    "if(req.method==='GET'&&p==='/favicon.ico'){res.writeHead(204);return res.end();}\nif(req.method==='GET'&&p==='/'){"
  );
  fs.writeFileSync("server.js", s, "utf8");
  console.log("OK: favicon.ico handled.");
}
