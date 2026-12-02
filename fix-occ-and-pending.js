const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Amboary ny `b` ao anatin'ny function occupied(...) na aiza na aiza misy azy
const occIdx = a.indexOf("function occupied(");
if (occIdx >= 0) {
  const endIdx = a.indexOf("\nfunction ", occIdx + 10);
  const blockEnd = endIdx >= 0 ? endIdx : Math.min(a.length, occIdx + 1500);
  const oldBlock = a.slice(occIdx, blockEnd);
  const newBlock = oldBlock.replace(/\.find\(b\s*=>/g, ".find(bk=>").replace(/\(b\.seat\|\|\[\]\)/g, "(bk.seat||[])");
  a = a.slice(0, occIdx) + newBlock + a.slice(blockEnd);
  console.log("Voavaha ny occupied()");
} else {
  console.log("Tsy hita ny 'function occupied('");
}

// 2. Raha mbola tsy misy openPendingDrivers, ampio eo ambony indrindra ao amin'ny app.js
if (!a.includes("function openPendingDrivers(")) {
  const fnDef = `async function openPendingDrivers(){try{const res=await apiReq('/api/guichet/pending-drivers');const list=res.accounts||[];const rows=list.length?list.map(u=>'<div class="trip"><div><b>'+esc(u.name)+'</b><div class="muted">'+esc(u.phone)+' · '+esc(u.vehicle||'')+' · '+(u.role==='parcelDriver'?'Chauffeur colis':'Chauffeur taxi-brousse')+'</div></div><button type="button" class="btn small" data-approve-driver="'+esc(u.phone)+'">Hankatoa</button></div>').join(''):'<div class="empty">Tsy misy chauffeur miandry fankatoavana.</div>';modal('Chauffeur miandry fankatoavana',rows,'Hiverina',d=>d.close());Array.from(document.querySelectorAll('[data-approve-driver]')).forEach(b=>b.onclick=async()=>{b.disabled=true;try{await apiReq('/api/guichet/approve-driver','POST',{phone:b.dataset.approveDriver});toast('Voamarina ny kaonty chauffeur.');$('#modal').close();openPendingDrivers()}catch(e){toast(e.message);b.disabled=false}})}catch(e){toast(e.message)}}\n`;
  a = fnDef + a;
  console.log("Nampidirina ny openPendingDrivers()");
}

fs.writeFileSync("app.js", a, "utf8");
