const fs = require("fs");
let s = fs.readFileSync("server.js", "utf8");

if (!s.includes("'/api/me'") && !s.includes('"/api/me"')) {
  const authRoutes = `
if(req.method==='GET'&&p==='/api/me'){
  if(!u)return send(res,401,{error:'Tsy tafiditra.'});
  let acc=db.accounts.find(a=>a.id===u.id);
  let r45=acc?count45(db,acc.phone):0;
  return send(res,200,{user:{...publicUser(acc||u),remote:true,reservations45d:r45}});
}
if(req.method==='POST'&&p==='/api/login'){
  let v=await body(req),ph=phone(v.phone),ip=clientIp(req);
  let wait=checkLoginLimit(ip,ph);
  if(wait)return send(res,429,{error:'Be loatra ny andrana. Andraso '+wait+' segondra.'});
  let acc=db.accounts.find(a=>phone(a.phone)===ph);
  let ok=false;
  if(acc&&acc.salt&&acc.hash){
    let h=crypto.scryptSync(String(v.pass||''),acc.salt,64).toString('hex');
    ok=crypto.timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(acc.hash,'hex'));
  }
  if(!acc||!ok){recordLoginFail(ip,ph);return send(res,401,{error:'Laharana finday na mot de passe diso.'});}
  if(acc.approved===false)return send(res,403,{error:'Miandry fankatoavan’ny Admin ity kaonty ity.'});
  clearLoginFail(ip,ph);
  let token=crypto.randomBytes(32).toString('hex');
  sessions.set(token,{user:publicUser(acc),expiresAt:Date.now()+SESSION_AGE*1000});
  let r45=count45(db,acc.phone);
  return send(res,200,{user:{...publicUser(acc),remote:true,reservations45d:r45}},{'Set-Cookie':sessionCookie(token,SESSION_AGE)});
}
if(req.method==='POST'&&p==='/api/logout'){
  let c=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('diamora_session='));
  let token=c&&decodeURIComponent(c.slice(c.indexOf('=')+1));
  if(token)sessions.delete(token);
  return send(res,200,{ok:true},{'Set-Cookie':'diamora_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
}
`;

  const anchor = "if(req.method==='POST'&&p==='/api/trips')";
  if (s.includes(anchor)) {
    s = s.replace(anchor, authRoutes + "\n" + anchor);
  }
}

fs.writeFileSync("server.js", s, "utf8");
console.log("Voapetraka ny /api/me, /api/login, /api/logout ao amin'ny server.js.");
