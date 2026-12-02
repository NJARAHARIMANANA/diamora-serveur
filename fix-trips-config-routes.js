const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

// Ataovy azo antoka fa ao anatin'ny async handler dia misy let db=load(), u=auth(req), p=...
if (s.includes("async function handleApi(req, res)") && !s.includes("let db=load()")) {
  s = s.replace(
    "async function handleApi(req, res) {\n  let db = load(), u = auth(req);\n  let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;\n  if (!p.startsWith('/api/')) return serveStatic(req, res, p);\n  try {",
    "async function handleApi(req, res) {\n  let p = new URL(req.url, 'http://' + (req.headers.host || '127.0.0.1')).pathname;\n  if (!p.startsWith('/api/')) return serveStatic(req, res, p);\n  let db = load(), u = auth(req);\n  try {"
  );
}

let addBlock = "";
if (!s.includes("'/api/public-config'")) {
  addBlock += `
if(req.method==='GET'&&p==='/api/public-config'){
  return send(res,200,{ok:true,app:'DiaMora',roles:['guichet','driver','parcelDriver','passenger']});
}
`;
}

if (!s.includes("'/api/trips'")) {
  addBlock += `
if(req.method==='GET'&&p==='/api/trips'){
  if(!u)return send(res,401,{error:'Tsy tafiditra.'});
  let ts=(db.trips||[]).filter(t=>u.role==='passenger'?t.kind!=='parcel':u.role==='guichet'?t.coop===u.coop:u.role==='driver'?t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind!=='parcel':u.role==='parcelDriver'&&t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind==='parcel');
  return send(res,200,{trips:ts.map(t=>safeTrip(t,u))});
}
`;
}

if (addBlock) {
  const anchor = "if(req.method==='POST'&&p==='/api/trips')";
  if (s.includes(anchor)) {
    s = s.replace(anchor, addBlock + "\n" + anchor);
  }
}

fs.writeFileSync("server.js", s, "utf8");
console.log("Voapetraka ny /api/public-config sy /api/trips ao amin'ny server.js.");
