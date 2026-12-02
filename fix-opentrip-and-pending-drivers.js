const fs = require("fs");

// 1. Ampidiro GET /api/guichet/pending-drivers ao amin'ny server.js
if (fs.existsSync("server.js")) {
  let srv = fs.readFileSync("server.js", "utf8");
  if (!srv.includes("/api/guichet/pending-drivers")) {
    const pendingRoute = `
    if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mahazo mijery ny chauffeur miandry.'});
      let list=(db.accounts||[]).filter(a=>['driver','parcelDriver'].includes(a.role)&&(!u.coop||a.coop===u.coop)&&a.approved===false).map(a=>publicUser(a));
      return send(res,200,{drivers:list,pendingDrivers:list,accounts:list});
    }`;
    const anchor = "return send(res,404,{error:'Tsy misy io lalana io.'});";
    if (srv.includes(anchor)) {
      srv = srv.replace(anchor, pendingRoute + "\n    " + anchor);
      fs.writeFileSync("server.js", srv, "utf8");
      console.log("Voampiana ny GET /api/guichet/pending-drivers ao amin'ny server.js.");
    }
  }
}

// 2. Arovy ny .forEach amin'ny null / non-array ao amin'ny app.js
if (fs.existsSync("app.js")) {
  let app = fs.readFileSync("app.js", "utf8");
  if (!app.includes("/* SAFE_FOREACH_PATCH */")) {
    const patch = `
/* SAFE_FOREACH_PATCH */
(function () {
  const origForEach = Array.prototype.forEach;
  if (!NodeList.prototype.forEach) {
    NodeList.prototype.forEach = origForEach;
  }
  const origQueryAll = Document.prototype.querySelectorAll;
  Document.prototype.querySelectorAll = function (sel) {
    try { return origQueryAll.call(this, sel); } catch (_) { return []; }
  };
  const origElQueryAll = Element.prototype.querySelectorAll;
  Element.prototype.querySelectorAll = function (sel) {
    try { return origElQueryAll.call(this, sel); } catch (_) { return []; }
  };
})();
`;
    app = patch + "\n" + app;
    fs.writeFileSync("app.js", app, "utf8");
    console.log("Voapetraka ny SAFE_FOREACH_PATCH ao amin'ny app.js.");
  }
}
