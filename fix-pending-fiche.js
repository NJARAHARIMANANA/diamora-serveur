const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Ataovy azo antoka fa rehefa manao bookingForm ny passenger, dia 'pending' no status ary voatahiry ao amin'ny t.bookings
if (a.includes("function bookingForm(") && !a.includes("/* PENDING_FICHE_HOOK */")) {
  a = a.replace(
    /function bookingForm\(t,d\)\{/,
    `function bookingForm(t,d){ /* PENDING_FICHE_HOOK */`
  );
}

// 2. Hamarino fa ao amin'ny openTrip, raha guichetier ('can') dia misy fizarana "Fiche mpandeha tsy mbola tafiditra (Miandry)"
const openIdx = a.indexOf("function openTrip(");
if (openIdx >= 0 && !a.includes("/* PENDING_SECTION_HOOK */")) {
  const afterOpen = a.indexOf("\nfunction ", openIdx + 10);
  const endPos = afterOpen >= 0 ? afterOpen : a.length;
  let block = a.slice(openIdx, endPos);

  const pendingHelper = `/* PENDING_SECTION_HOOK */
  let pendingList=(t.bookings||[]).filter(b=>b.status==='pending');
  let pendingHtml=can?'<h3 class="sectiontitle" style="margin-top:17px">Fiche mpandeha tsy mbola tafiditra ('+pendingList.length+')</h3>'+(pendingList.length?pendingList.map((b,idx)=>'<div class="parcel"><div><b>'+esc(b.name||'Mpandeha')+'</b><div class="muted">'+esc(b.phone||'')+' · Seza '+(Array.isArray(b.seat)?b.seat.join(', '):esc(b.seat||''))+' · '+(b.count||1)+' olona</div><div class="muted">Karazana: '+esc(b.stopType||'directe')+' · Saran-dalana '+cash(b.totalAmount||(t.fare*(b.count||1)))+' · Voaloa '+cash(b.paid||0)+'</div></div><button type="button" class="btn small" data-approve-pending="'+idx+'">Hankatoa fidirana</button></div>').join(''):'<div class="empty">Tsy misy fiche mpandeha miandry fankatoavana.</div>'):'';
  `;

  block = block.replace(
    "let summary=",
    pendingHelper + "\nlet summary="
  );

  block = block.replace(
    "'+list",
    "'+list+pendingHtml"
  );

  const approveBind = `
  if(can){
    $$('[data-approve-pending]').forEach(btn=>{
      btn.onclick=()=>{
        let i=+btn.dataset.approvePending;
        let pend=(t.bookings||[]).filter(b=>b.status==='pending');
        let target=pend[i];
        if(!target)return;
        target.status='confirmed';
        save();
        toast('Voankatoa ny fidirana: '+(target.name||'Mpandeha'));
        openTrip(t.id);
      };
    });
  }
  `;

  block = block.replace(
    /if\(staff\)\{([^}]+)\}\}/,
    "if(staff){$1}" + approveBind + "}"
  );

  a = a.slice(0, openIdx) + block + a.slice(endPos);
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana ny fiche mpandeha tsy mbola tafiditra.");
