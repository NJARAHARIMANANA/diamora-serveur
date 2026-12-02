const fs = require("fs");

// 1. server.js: favicon.ico 204
let s = fs.readFileSync("server.js", "utf8");
if (!s.includes("/favicon.ico")) {
  s = s.replace(
    "if(req.method==='GET'&&p==='/'){",
    "if(req.method==='GET'&&p==='/favicon.ico'){res.writeHead(204);return res.end();}\nif(req.method==='GET'&&p==='/'){"
  );
  fs.writeFileSync("server.js", s, "utf8");
}

// 2. app.js: manampy fallback clipboard ho an'ny bokotra SMS rehefa amin'ny PC
let a = fs.readFileSync("app.js", "utf8");
a = a.replace(
  '<a class="btn secondary" href="sms:\'+esc(cleanPh)+\'?body=\'+encodeURIComponent(autoMsg)+\'">Handefa SMS</a>',
  '<a class="btn secondary" id="sendsmsbtn" href="sms:\'+esc(cleanPh)+\'?body=\'+encodeURIComponent(autoMsg)+\'">Handefa SMS</a>'
);
a = a.replace(
  "$('#copyautomsg').onclick=()=>{navigator.clipboard?.writeText(autoMsg).catch(()=>{});toast('Nadika ny message automatique.')};",
  "$('#copyautomsg').onclick=()=>{navigator.clipboard?.writeText(autoMsg).catch(()=>{});toast('Nadika ny message automatique.')};if($('#sendsmsbtn')){$('#sendsmsbtn').onclick=()=>{navigator.clipboard?.writeText(cleanPh+' : '+autoMsg).catch(()=>{});toast('Raha amin’ny PC ianao dia efa nadika ny laharana sy ny SMS.')}};"
);
fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanadiovana favicon sy SMS fallback.");
