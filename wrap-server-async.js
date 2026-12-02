const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

// Raha misy `if(req.method==='POST'&&p==='/api/trips')` tsy voahodidin'ny async handler,
// ampidiro eo amboniny ny fanombohan'ny async request handler raha tsy mbola misy
if (!/async\s*\(\s*req\s*,\s*res\s*\)\s*=>|async\s+function\s+[a-zA-Z0-9_]+\s*\(\s*req\s*,\s*res\s*\)/.test(s)) {
  const target = "if(req.method==='POST'&&p==='/api/trips')";
  const idx = s.indexOf(target);
  if (idx >= 0) {
    const prefix = `async function handleApi(req, res) {
  let db = load(), u = auth(req);
  let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;
  try {
`;
    s = s.slice(0, idx) + prefix + s.slice(idx);
  }
}

fs.writeFileSync("server.js", s, "utf8");
