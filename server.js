const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname,dataDir=path.join(root,'data'),dbFile=path.join(dataDir,'store.json'),sessions=new Map(),loginAttempts=new Map(),SESSION_AGE=2592000,WINDOW_MS=15*60*1000,MAX_FAILS=8,types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
fs.mkdirSync(dataDir,{recursive:true});if(!fs.existsSync(dbFile))fs.writeFileSync(dbFile,JSON.stringify({accounts:[],trips:[],parcels:[],audit:[],licenseRequests:[]},null,2));
if(!process.env.DIAMORA_ADMIN_TOKEN&&process.env.NODE_ENV!=='production'){process.env.DIAMORA_ADMIN_TOKEN=crypto.randomBytes(32).toString('hex');console.log('Fanalahidy admin vonjimaika (tehirizo manokana): '+process.env.DIAMORA_ADMIN_TOKEN)}
function load(){return JSON.parse(fs.readFileSync(dbFile,'utf8'))}
function save(d){let tmp=dbFile+'.tmp';fs.writeFileSync(tmp,JSON.stringify(d,null,2),{mode:0o600});fs.renameSync(tmp,dbFile)}
function phone(s){let p=String(s||'').split('').filter(c=>c>='0'&&c<='9').join('');return p.startsWith('261')?'0'+p.slice(3):p}
function vehicle(s){return String(s||'').trim().toUpperCase().replace(/\s+/g,' ')}
function id(prefix){return prefix+'-'+crypto.randomBytes(5).toString('hex').toUpperCase()}
function clientIp(req){let xf=String(req.headers['x-forwarded-for']||'').split(',')[0].trim();return xf||req.socket?.remoteAddress||'unknown'}
function send(res,status,data,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin',...headers});res.end(JSON.stringify(data))}
function body(req){return new Promise((resolve,reject)=>{let buf='',size=0;req.on('data',c=>{size+=c.length;if(size>6*1024*1024){reject(Object.assign(new Error('Payload lehibe loatra'),{status:413}));req.destroy()}else buf+=c});req.on('end',()=>{try{resolve(buf?JSON.parse(buf):{})}catch{reject(Object.assign(new Error('JSON tsy mety'),{status:400}))}});req.on('error',reject)})}
function publicUser(a){return {id:a.id,name:a.name,phone:a.phone,role:a.role,coop:a.coop,workplace:a.workplace||'',vehicle:a.vehicle||'',selfie:!!a.selfie,trialUntil:a.trialUntil||null,subUntil:a.subUntil||null}}
function pruneSessions(){let now=Date.now();for(let [k,s] of sessions.entries())if(s.expiresAt<=now)sessions.delete(k)}
function auth(req){pruneSessions();let c=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('diamora_session='));let token=c&&decodeURIComponent(c.slice(c.indexOf('=')+1));let s=token&&sessions.get(token);return s&&s.expiresAt>Date.now()?s.user:null}
function rateKey(ip,ph){return ip+'|'+ph}
function checkLoginLimit(ip,ph){let now=Date.now(),k=rateKey(ip,ph),row=loginAttempts.get(k);if(!row||now-row.firstAt>WINDOW_MS){loginAttempts.set(k,{count:0,firstAt:now});return null}if(row.count>=MAX_FAILS){let waitSec=Math.max(1,Math.ceil((WINDOW_MS-(now-row.firstAt))/1000));return waitSec}return null}
function recordLoginFail(ip,ph){let now=Date.now(),k=rateKey(ip,ph),row=loginAttempts.get(k);if(!row||now-row.firstAt>WINDOW_MS)loginAttempts.set(k,{count:1,firstAt:now});else row.count+=1}
function clearLoginFail(ip,ph){loginAttempts.delete(rateKey(ip,ph))}
function licensed(db,u){if(u.role==='passenger')return true;let a=db.accounts.find(x=>x.id===u.id);if(!a)return false;let trialUntil=a.trialUntil?Date.parse(a.trialUntil):NaN;return !!((a.subUntil&&Date.parse(a.subUntil)>Date.now())||trialUntil>Date.now())}
function count45(db,ph){return db.trips.flatMap(t=>t.bookings).filter(b=>b.status==='confirmed'&&b.phone===ph&&Date.now()-Date.parse(b.createdAt)<=45*86400000).length}
function sessionCookie(token,age){return 'diamora_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(process.env.COOKIE_SECURE==='1'?'; Secure':'')}
function audit(db,u,action,target){db.audit.push({id:id('A'),actor:u.id,role:u.role,action,target,at:new Date().toISOString()});if(db.audit.length>10000)db.audit.splice(0,1000)}

function isTripSettled(t){return !!(t && (t.versementDone || t.settled || t.status === 'completed'));}

function ownTrip(db,u,t){if(!t||t.coop!==u.coop)return false;if(u.role==='guichet')return true;if(u.role==='driver'||u.role==='parcelDriver'){return (!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle)}return false}
function safeTrip(t,u){let x={...t,bookings:t.bookings||[]};if(u.role==='passenger')x.bookings=x.bookings.filter(b=>['confirmed','pending'].includes(b.status)).map(b=>({id:b.id,seat:b.seat,count:b.count,status:b.status,stopType:b.stopType||'',stopPlace:b.stopPlace||''}));else if(u.role==='driver'||u.role==='parcelDriver'){let mine=(!t.driver||t.driver===u.name)&&(!u.vehicle||t.vehicle===u.vehicle);x.bookings=mine?x.bookings.filter(b=>b.status==='confirmed').map(b=>({id:b.id,name:b.name,phone:b.phone,seat:b.seat,count:b.count,paid:b.paid,status:b.status,stopType:b.stopType||'',stopPlace:b.stopPlace||'',payMode:b.payMode||''})):[]}return x}

/* STATIC_FILES_SERVE */
function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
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

async function handleApi(req, res) {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  let p = new URL(req.url || '/', 'http://' + (req.headers.host || '127.0.0.1')).pathname;
  if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
  if (!p.startsWith('/api/')) return serveStatic(req, res, p);
  let db = load(), u = auth(req);
  try {
    if(req.method==='GET'&&p==='/api/me'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let acc=(db.accounts||[]).find(a=>a.id===u.id);
      let r45=acc?count45(db,acc.phone):0;
      return send(res,200,{user:{...publicUser(acc||u),remote:true,reservations45d:r45}});
    }
    if(req.method==='POST'&&p==='/api/register'){
      let v=await body(req);
      let rRole=(v.role==='owner'||v.role==='tompona fiara'||v.role==='tompona_fiara')?'owner':v.role;
      let allowedRoles=['passenger','guichet','driver','parcelDriver','owner'];
      if(!allowedRoles.includes(rRole))return send(res,400,{error:'Tsy ekena ity anjara asa ity.'});
      let nm=String(v.name||'').trim(),ph=phone(v.phone||''),pw=String(v.pass||'');
      if(nm.length<2||!ph||pw.length<8)return send(res,400,{error:'Fenoy tsara ny anarana, finday, ary mot de passe (8+ litera).'});
      if((db.accounts||[]).some(a=>phone(a.phone)===ph))return send(res,409,{error:'Efa misy kaonty mampiasa io laharana finday io.'});
      let needsApproval=['guichet','driver','parcelDriver','owner'].includes(rRole);
      let vehNo=vehicle(v.vehicle||v.plate||v.vehiclePlate||'').slice(0,40);
      let acc={
        id:id('U'),
        name:nm.slice(0,100),
        phone:ph,
        pass:pw,
        role:rRole,
        coop:String(v.coop||'').slice(0,100),
        workplace:String(v.workplace||'').slice(0,100),
        vehicle:vehNo,
        plate:vehNo,
        approved:!needsApproval,
        trialUntil:new Date(Date.now()+90*86400000).toISOString(),
        createdAt:new Date().toISOString()
      };
      db.accounts=db.accounts||[];
      db.accounts.push(acc);
      if(typeof audit==='function')audit(db,acc,'account_registered',acc.id);
      save(db);
      if(needsApproval){
        return send(res,201,{pending:true,message:'Voaray ny fangatahana kaonty. Miandry fankatoavan?ny Admin alohan?ny hidirana.'});
      }
      let token=crypto.randomBytes(32).toString('hex');
      sessions.set(token,{user:publicUser(acc),expiresAt:Date.now()+SESSION_AGE*1000});
      return send(res,201,{user:{...publicUser(acc),remote:true,reservations45d:0}},{'Set-Cookie':sessionCookie(token,SESSION_AGE)});
    }
    if(req.method==='POST'&&p==='/api/login'){
      let v=await body(req),ph=phone(v.phone),ip=clientIp(req);
      let wait=checkLoginLimit(ip,ph);
      if(wait)return send(res,429,{error:'Be loatra ny andrana. Andraso '+wait+' segondra.'});
      let acc=(db.accounts||[]).find(a=>phone(a.phone)===ph);
      let ok=false;
      /* DIAMORA_LOGIN_HASH_SAFE */ if(acc&&acc.salt&&acc.hash){
        let h=crypto.scryptSync(String(v.pass||''),acc.salt,64).toString('hex');
        ok=crypto.timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(acc.hash,'hex'));
      }else if(acc&&acc.pass&&String(v.pass||'')===String(acc.pass)){ok=true;let s=crypto.randomBytes(16).toString('hex');acc.salt=s;acc.hash=crypto.scryptSync(String(v.pass||''),s,64).toString('hex');save(db);}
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
    if(req.method==='GET'&&p==='/api/public-config'){
      return send(res,200,{ok:true,app:'DiaMora',roles:['guichet','driver','parcelDriver','passenger']});
    }
    if(req.method==='GET'&&p==='/api/trips'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let ts=(db.trips||[]).filter(t=>u.role==='passenger'?t.kind!=='parcel':u.role==='guichet'?t.coop===u.coop:u.role==='driver'?t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind!=='parcel':u.role==='parcelDriver'&&t.coop===u.coop&&t.vehicle===u.vehicle&&t.kind==='parcel');
      return send(res,200,{trips:ts.map(t=>safeTrip(t,u))});
    }
    if(req.method==='POST'&&p==='/api/trips'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mamorona dia.'});let v=await body(req);if(!v.from||!v.to||!v.date||!v.vehicle)return send(res,400,{error:'Tsy feno ny mombamomba ny dia.'});let kind=v.kind==='parcel'?'parcel':'taxi',vehicleNo=vehicle(v.vehicle).slice(0,40),driverAcc=db.accounts.find(a =>a.approved&&a.coop===u.coop&&a.vehicle===vehicleNo&&a.role===(kind==='parcel'?'parcelDriver':'driver'));if(!driverAcc)return send(res,409,{error:'Tsy misy chauffeur voamarina mifandray amin’io laharan-fiara sy koperativa io.'});let t={id:id('D'),coop:u.coop,kind,from:String(v.from).slice(0,100),to:String(v.to).slice(0,100),date:v.date,time:v.time||'',call:v.call||'',vehicle:vehicleNo,driver:driverAcc.name,driverId:driverAcc.id,seats:v.kind==='parcel'?0:Math.max(2,Math.min(80,+v.seats||22)),perBench:v.kind==='parcel'?0:Math.max(1,Math.min(8,+v.perBench||4)),fare:Math.max(0,+v.fare||0),share:Math.max(0,Math.min(100,+v.share||0)),bookings:[],createdAt:new Date().toISOString()};db.trips.unshift(t);audit(db,u,'trip_created',t.id);save(db);return send(res,201,{trip:t})}
    let bookRoute=p.match(/^\/api\/trips\/([^/]+)\/bookings$/);
    if(req.method==='POST'&&bookRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let t=db.trips.find(x =>x.id===bookRoute[1]);if(!t)return send(res,404,{error:'Tsy hita ity dia ity.'});if(u.role==='passenger'){if(t.kind==='parcel')return send(res,403,{error:'Tsy azo avy amin’ny mpandeha ny colis.'})}else{if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet'||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity dia ity.'})}let v=await body(req),seats=(v.seat||[]).map(Number),occupied=t.bookings.filter(b=>['confirmed','pending'].includes(b.status)).flatMap(b=>b.seat);if(!phone(v.phone)||!seats.length||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||occupied.includes(n)))return send(res,409,{error:'Seza na laharana tsy mety, na efa voafandrika.'});let sender=db.accounts.find(a=>a.phone===phone(v.phone)&&a.role==='passenger'),count=db.trips.flatMap(x=>x.bookings).filter(b=>b.status==='confirmed'&&b.phone===phone(v.phone)&&Date.now()-Date.parse(b.createdAt)<=45*86400000).length;if(count>=6&&(!sender||!sender.subUntil||Date.parse(sender.subUntil)<Date.now()))return send(res,402,{error:'Efa mihoatra ny 6 réservation tao anatin’ny 45 andro. Mila abonnement.'});let b={id:id('R'),name:String(v.name||'').slice(0,100),phone:phone(v.phone),seat:seats,count:seats.length,paid:(v.payMode==='PA'?0:Math.max(0,+v.paid||0)),customFare:(v.customFare!==undefined&&v.customFare!==''?Math.max(0,+v.customFare):null),stopType:String(v.stopType||'directe').slice(0,30),stopPlace:String(v.stopPlace||'').slice(0,100),payMode:String(v.payMode||'').slice(0,30),customFare:(v.customFare!==undefined&&v.customFare!==''?Math.max(0,+v.customFare):null),cin:String(v.cin||'').slice(0,30),address:String(v.address||'').slice(0,150),status:(u.role==='passenger'?'pending':(v.status||'confirmed')),createdAt:new Date().toISOString()};t.bookings.push(b);audit(db,u,b.status==='pending'?'booking_pending':'booking_confirmed',b.id);save(db);return send(res,201,{booking:b,trip:safeTrip(t,u)})}
    let bookingRoute=p.match(/^\/api\/bookings\/([^/]+)$/);
    if(req.method==='PATCH'&&bookingRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let t=db.trips.find(x =>x.bookings.some(b=>b.id===bookingRoute[1]));if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});/* DRIVER_CONFIRM_PATCH */ if(!['guichet','driver','parcelDriver'].includes(u.role)||!t||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manova ity réservation ity.'});let b=t.bookings.find(x=>x.id===bookingRoute[1]),v=await body(req);if(v.status==='cancelled'){b.status='cancelled';b.cancelledAt=new Date().toISOString()}else if(v.status==='confirmed'){b.status='confirmed';b.confirmedAt=new Date().toISOString();b.confirmedNotified=true}else{let seats=(v.seat||b.seat).map(Number),taken=t.bookings.filter(x=>x!==b&&['confirmed','pending'].includes(x.status)).flatMap(x=>x.seat);if(seats.length!==b.count||new Set(seats).size!==seats.length||seats.some(n=>n<1||n>t.seats||taken.includes(n)))return send(res,409,{error:'Misy seza efa voafandrika na tsy mety.'});b.name=String(v.name??b.name).slice(0,100);b.phone=phone(v.phone||b.phone);b.paid=Math.max(0,+(v.paid??b.paid));b.seat=seats}audit(db,u,'booking_updated',b.id);save(db);return send(res,200,{trip:safeTrip(t,u)})}
    if(req.method==='GET'&&p==='/api/parcels'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let ps=db.parcels.filter(x =>u.role==='guichet'?x.coop===u.coop:u.role==='passenger'?x.senderPhone===u.phone:u.role==='parcelDriver'&&db.trips.some(t=>t.id===x.trip&&t.coop===u.coop&&t.vehicle===u.vehicle));return send(res,200,{parcels:ps.map(x=>u.role==='passenger'?{...x,phone:x.senderPhone}:x)})}
    if(req.method==='POST'&&p==='/api/parcels'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no manoratra colis.'});let v=await body(req),t=db.trips.find(x =>x.id===v.trip&&x.coop===u.coop);if(!t||!v.item||!phone(v.phone))return send(res,400,{error:'Hamarino ny dia sy ny mombamomba ny colis.'});let c={id:id('C'),coop:u.coop,trip:t.id,item:String(v.item).slice(0,150),weight:String(v.weight||'').slice(0,50),from:String(v.from||'').slice(0,100),senderPhone:phone(v.phone),receiverPhone:phone(v.receiverPhone||v.recipientPhone||''),to:String(v.to||'').slice(0,100),place:String(v.place||'').slice(0,150),price:Math.max(0,+v.price||0),paid:Math.max(0,+v.paid||0),photo:cleanImg(v.photo),status:'Voaray tao amin’ny guichet',updated:new Date().toISOString(),updatedBy:u.name};db.parcels.unshift(c);audit(db,u,'parcel_created',c.id);save(db);return send(res,201,{parcel:c})}
    let parcelRoute=p.match(/^\/api\/parcels\/([^/]+)$/);
    if(req.method==='PATCH'&&parcelRoute){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let c=db.parcels.find(x =>x.id===parcelRoute[1]);if(!c)return send(res,404,{error:'Tsy hita ny colis.'});let t=db.trips.find(x=>x.id===c.trip),allowed=u.role==='guichet'&&c.coop===u.coop||u.role==='parcelDriver'&&t&&t.coop===u.coop&&t.vehicle===u.vehicle;if(!allowed)return send(res,403,{error:'Tsy mahazo manavao ity colis ity.'});if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});let v=await body(req);if(v.status)c.status=String(v.status);if(u.role==='guichet'&&v.paid!==undefined)c.paid=Math.max(0,+v.paid||0);c.updated=new Date().toISOString();c.updatedBy=u.name;audit(db,u,'parcel_updated',c.id);save(db);return send(res,200,{parcel:c})}
    if(req.method==='POST'&&p==='/api/license-requests'){if(!u)return send(res,401,{error:'Tsy tafiditra.'});let v=await body(req),r={id:id('L'),account:u.id,phone:u.phone,amount:Math.max(0,+v.amount||0),reference:String(v.reference||'').slice(0,100),status:'Miandry fanamarinana',createdAt:new Date().toISOString()};db.licenseRequests.push(r);audit(db,u,'license_requested',r.id);save(db);return send(res,201,{request:r})}
    
    let versementRoute=p.match(/^\/api\/trips\/([^/]+)\/versement$/);
    if(req.method==='POST'&&versementRoute){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let t=(db.trips||[]).find(x=>x.id===versementRoute[1]);
      if(!t)return send(res,404,{error:'Tsy hita ity dia ity.'});
      if(!licensed(db,u))return send(res,402,{error:'Lany ny licence.'});
      if(!['guichet','driver'].includes(u.role)||!ownTrip(db,u,t))return send(res,403,{error:'Tsy mahazo manamarika ny versement ity.'});
      t.versementDone=true;t.versementAt=new Date().toISOString();t.sentToDriver=true;t.status='completed';
      audit(db,u,'versement_completed',t.id);save(db);
      return send(res,200,{trip:safeTrip(t,u)});
    }
    
    if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mahazo mijery ny chauffeur miandry.'});
      let list=(db.accounts||[]).filter(a=>['driver','parcelDriver'].includes(a.role)&&(!u.coop||a.coop===u.coop)&&a.approved===false).map(a=>publicUser(a));
      return send(res,200,{drivers:list,pendingDrivers:list,accounts:list});
    }
    
    /* CONFIRM_DRIVER_ROUTES_V3 */
    if(req.method==='GET'&&p==='/api/guichet/pending-drivers'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mahazo mijery.'});
      let list=(db.accounts||[]).filter(a=>['driver','parcelDriver'].includes(a.role)&&(!u.coop||a.coop===u.coop)&&a.approved===false).map(a=>publicUser(a));
      return send(res,200,{drivers:list,pendingDrivers:list,accounts:list});
    }
    let approveDrvRoute=p.match(/^\/api\/(?:guichet\/approve-driver|accounts\/([^/]+)\/approve)$/);
    if((req.method==='POST'||req.method==='PATCH')&&approveDrvRoute){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      if(u.role!=='guichet')return send(res,403,{error:'Guichetier ihany no mankatoa chauffeur.'});
      let v=await body(req);
      let targetId=approveDrvRoute[1]||v.id||v.driverId||v.accountId;
      let acc=(db.accounts||[]).find(a=>a.id===targetId||phone(a.phone)===phone(v.phone||''));
      if(!acc)return send(res,404,{error:'Tsy hita io chauffeur io.'});
      if(u.coop&&acc.coop&&acc.coop!==u.coop)return send(res,403,{error:'Tsy ao amin’ny koperativanao io chauffeur io.'});
      acc.approved=v.approved===false?false:true;
      acc.approvedAt=new Date().toISOString();
      acc.approvedBy=u.name;
      audit(db,u,'driver_approved',acc.id);
      save(db);
      return send(res,200,{ok:true,account:publicUser(acc),driver:publicUser(acc)});
    }
    
    let adminApproveRoute=p.match(/^\/api\/admin\/accounts\/([^/]+)\/approve$/);
    if(req.method==='GET'&&p==='/api/admin/accounts'){
      let tok=String(req.headers['x-admin-token']||(req.headers.authorization||'').replace(/^Bearer\s+/i,'')).trim();
      if(!process.env.DIAMORA_ADMIN_TOKEN||tok!==process.env.DIAMORA_ADMIN_TOKEN)return send(res,401,{error:'Tsy nahazo alalana (Admin token).'});
      let list=(db.accounts||[]).map(a=>({...publicUser(a),approved:a.approved!==false,approvedByAdmin:!!a.approvedByAdmin,carteGrise:a.carteGrise||'',plate:a.plate||a.vehicle||'',createdAt:a.createdAt||''}));
      return send(res,200,{accounts:list});
    }
    if((req.method==='POST'||req.method==='PATCH')&&adminApproveRoute){
      let tok=String(req.headers['x-admin-token']||(req.headers.authorization||'').replace(/^Bearer\s+/i,'')).trim();
      if(!process.env.DIAMORA_ADMIN_TOKEN||tok!==process.env.DIAMORA_ADMIN_TOKEN)return send(res,401,{error:'Tsy nahazo alalana (Admin token).'});
      let v=await body(req).catch(()=>({}));
      let targetId=adminApproveRoute[1]||v.id||v.accountId;
      let acc=(db.accounts||[]).find(a=>a.id===targetId||phone(a.phone)===phone(v.phone||''));
      if(!acc)return send(res,404,{error:'Tsy hita io kaonty io.'});
      acc.approved=v.approved===false?false:true;
      acc.approvedByAdmin=acc.approved;
      acc.approvedAt=new Date().toISOString();
      acc.approvedBy='Admin';
      if(typeof audit==='function')audit(db,{id:'admin',role:'admin'},'admin_account_approved',acc.id);
      save(db);
      return send(res,200,{ok:true,account:{...publicUser(acc),approved:acc.approved,approvedByAdmin:acc.approvedByAdmin}});
    }
    
    if(req.method==='GET'&&p==='/api/app-version'){
      return send(res,200,{
        appId:'mg.diamora.app',
        latestVersion:String(process.env.APP_LATEST_VERSION||'1.0.1'),
        minSupportedVersion:String(process.env.APP_MIN_VERSION||'1.0.0'),
        message:String(process.env.APP_UPDATE_MESSAGE||'Misy fanavaozana vaovao ho an?ny DiaMora.'),
        apkUrl:String(process.env.APP_APK_URL||'')
      });
    }
    
    if(req.method==='GET'&&p==='/api/owner/dashboard'){
      if(!u)return send(res,401,{error:'Tsy tafiditra.'});
      let acc=(db.accounts||[]).find(a=>a.id===u.id)||u;
      if(acc.role!=='owner')return send(res,403,{error:'Tompona fiara ihany no mahazo miditra.'});
      let rawPlates=[acc.vehicle,acc.plate,acc.vehiclePlate,...(Array.isArray(acc.plates)?acc.plates:[])].filter(Boolean);
      let normPlates=[...new Set(rawPlates.map(x=>vehicle(x).replace(/\s+/g,'')).filter(Boolean))];
      let matchPlate=v=>{
        let nv=vehicle(v||'').replace(/\s+/g,'');
        return nv && normPlates.includes(nv);
      };
      let trips=(db.trips||[]).filter(t=>matchPlate(t.vehicle)&&(!acc.coop||!t.coop||t.coop===acc.coop));
      let tripIds=new Set(trips.map(t=>t.id));
      let parcels=(db.parcels||[]).filter(c=>tripIds.has(c.trip)||matchPlate(c.vehicle));
      let drivers=(db.accounts||[]).filter(a=>['driver','parcelDriver'].includes(a.role)&&matchPlate(a.vehicle)&&(!acc.coop||!a.coop||a.coop===acc.coop)).map(a=>publicUser(a));
      return send(res,200,{
        ok:true,
        plates:rawPlates,
        approved:acc.approved!==false,
        approvedByAdmin:!!acc.approvedByAdmin||acc.approved!==false,
        trips,
        parcels,
        drivers
      });
    }
    
    /* DIAMORA_PARCEL_RESET_PLATE_SYNC_V1 */
    if(req.method==='POST'&&p==='/api/auth/reset-password'){
      let v=await body(req).catch(()=>({}));
      let ph=phone(v.phone||''), np=String(v.newPass||''), nm=String(v.name||'').trim().toLowerCase();
      if(!ph||np.length<8)return send(res,400,{error:'Fenoy ny laharana finday sy mot de passe vaovao (8+ litera).'});
      let acc=(db.accounts||[]).find(a=>phone(a.phone)===ph);
      if(!acc)return send(res,404,{error:'Tsy hita io laharana finday io.'});
      if(nm&&String(acc.name||'').trim().toLowerCase()!==nm)return send(res,403,{error:'Tsy mifanaraka amin?ny anaran?ny kaonty.'});
      let salt=crypto.randomBytes(16).toString('hex');
      acc.salt=salt;
      acc.hash=crypto.scryptSync(np,salt,64).toString('hex');
      acc.pass=np;
      if(typeof audit==='function')audit(db,acc,'password_reset',acc.id);
      save(db);
      return send(res,200,{ok:true,message:'Voasolo ny mot de passe. Afaka miditra ianao izao.'});
    }
    
    /* DIAMORA_SERVE_ADMIN_FILES */
    if(req.method==='GET'&&(p==='/admin'||p==='/admin.html'||p==='/admin.js')){
      const targetFile=p==='/admin.js'?'admin.js':'admin.html';
      const fullPath=require('path').join(__dirname,targetFile);
      if(fs.existsSync(fullPath)){
        const cType=targetFile.endsWith('.js')?'application/javascript; charset=utf-8':'text/html; charset=utf-8';
        res.writeHead(200,{'Content-Type':cType});
        return res.end(fs.readFileSync(fullPath));
      }
    }
    return send(res,404,{error:'Tsy misy io lalana io.'});
  } catch(e) {
    return send(res,e.status||500,{error:e.status?e.message:'Nisy olana tamin’ny fangatahana.'});
  }
}
const host=process.env.HOST || '0.0.0.0',port=Number(process.env.PORT||8080);http.createServer(handleApi).listen(port,host,()=>console.log('DiaMora mandeha amin’ny http://'+host+':'+port));