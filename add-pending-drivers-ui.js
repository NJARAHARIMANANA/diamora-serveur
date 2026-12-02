const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

if (!a.includes("function openPendingDrivers")) {
  const fnCode = `
async function openPendingDrivers(){
  if(db.user&&db.user.role!=='guichet')return toast('Guichetier ihany no afaka manamarina chauffeur.');
  let list=[];
  if(db.user&&db.user.remote){
    try{
      let res=await apiReq('/api/guichet/pending-drivers');
      list=res.accounts||[];
    }catch(e){
      return toast(e.message||'Tsy afaka naka ny lisitry ny chauffeur miandry.');
    }
  }else{
    list=(db.accounts||[]).filter(x=>['driver','parcelDriver'].includes(x.role)&&x.coop===db.user.coop&&!x.approved);
  }
  let rows=list.map(x=>'<div class="parcel"><div><b>'+esc(x.name||'Chauffeur')+'</b><div class="muted">'+esc(x.phone||'')+' · '+esc(x.vehicle||'')+' · '+role(x.role)+'</div><div class="muted">Koperativa: '+esc(x.coop||'')+'</div></div><button type="button" class="btn small" data-approve-driver="'+esc(x.phone||'')+'">Hankatoa</button></div>').join('');
  modal('Chauffeur miandry fankatoavana',rows||'<div class="empty">Tsy misy chauffeur miandry fankatoavana amin’izao.</div>','Akatona',d=>d.close());
  $$('[data-approve-driver]').forEach(btn=>{
    btn.onclick=async()=>{
      let ph=btn.dataset.approveDriver;
      if(db.user&&db.user.remote){
        try{
          await apiReq('/api/guichet/approve-driver','POST',{phone:ph});
          toast('Voamarina ny kaonty chauffeur.');
          openPendingDrivers();
        }catch(e){
          toast(e.message||'Tsy afaka nankatoa.');
        }
      }else{
        let acc=(db.accounts||[]).find(x=>x.phone===ph);
        if(acc){acc.approved=true;save();}
        toast('Voamarina ny kaonty chauffeur.');
        openPendingDrivers();
      }
    };
  });
}
`;
  const target = "function action(a){";
  if (a.includes(target)) {
    a = a.replace(target, fnCode + "\n" + target);
  } else {
    a = a + "\n" + fnCode;
  }
  fs.writeFileSync("app.js", a, "utf8");
  console.log("Tafiditra ao amin'ny app.js ny openPendingDrivers().");
} else {
  console.log("Efa misy ny openPendingDrivers().");
}
