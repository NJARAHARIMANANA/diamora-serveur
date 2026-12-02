const fs = require("fs");
const path = require("path");
let s = fs.readFileSync("server.js", "utf8");

if (!s.includes("/* STATIC_FILES_SERVE */")) {
  const staticBlock = `/* STATIC_FILES_SERVE */
function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\\/+/, '');
  let full = path.resolve(root, rel);
  if (!full.startsWith(path.resolve(root))) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    let idx = path.join(root, 'index.html');
    if (pathname === '/' && fs.existsSync(idx)) full = idx;
    else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
  }
  let ext = path.extname(full).toLowerCase();
  let mime = types[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
  fs.createReadStream(full).pipe(res);
}
`;

  // Ampidiro eo ambonin'ny handleApi na eo alohan'ny http.createServer
  if (s.includes("async function handleApi(req, res)")) {
    s = s.replace(
      "async function handleApi(req, res) {",
      staticBlock + "\nasync function handleApi(req, res) {"
    );
    s = s.replace(
      "let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;\n  try {",
      "let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;\n  if (!p.startsWith('/api/')) return serveStatic(req, res, p);\n  try {"
    );
  }
}

fs.writeFileSync("server.js", s, "utf8");
console.log("Voapetraka ny serveStatic ao amin'ny server.js.");
