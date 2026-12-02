const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

// Raha misy `async function handleApi(req, res)` fa tsy misy `run`, ataovy alias na ampiasao ao amin'ny createServer
if (s.includes("async function handleApi(req, res)") && !/\b(async\s+function|const|let|var)\s+run\b/.test(s)) {
  s = s.replace(
    /http\.createServer\(\s*run\s*\)/g,
    "http.createServer(handleApi)"
  );
}

// Raha mbola misy `http.createServer(run)` tsy mbola voafaritra ny `run`, amboary `run` ho `async function run(req, res)`
if (!/\b(async\s+function|const|let|var)\s+(run|handleApi)\b/.test(s)) {
  const target = "if(req.method==='POST'&&p==='/api/trips')";
  const idx = s.indexOf(target);
  if (idx >= 0) {
    const prefix = `async function run(req, res) {
  let db = load(), u = auth(req);
  let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;
  try {
`;
    s = s.slice(0, idx) + prefix + s.slice(idx);
  }
}

fs.writeFileSync("server.js", s, "utf8");
console.log("Voavaha ny ReferenceError run ao amin'ny server.js.");
