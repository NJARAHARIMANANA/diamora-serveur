const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Lisitry ny commune/distrika + fanampiana toerana + fanovana ny newTrip
const placesBlock = `
const DEFAULT_MG_PLACES=["Antananarivo Renivohitra","Antananarivo Atsimondrano","Antananarivo Avaradrano","Ambohidratrimo","Andramasina","Anjozorobe","Ankazobe","Manjakandriana","Antsirabe I","Antsirabe II","Ambatolampy","Antanifotsy","Betafo","Faratsiho","Mandoto","Toamasina I","Toamasina II","Ambatondrazaka","Amparafaravola","Andilamena","Anosibe An'ala","Fenoarivo Atsinanana","Maroantsetra","Mananara Avaratra","Sainte-Marie","Vatomandry","Mahanoro","Brickaville","Mahajanga I","Mahajanga II","Ambato-Boeni","Marovoay","Mitsinjo","Soalala","Maevatanana","Kandreho","Tsaratanana","Port-Bergé","Mampikony","Mandritsara","Befandriana-Avaratra","Antsohihy","Analalava","Bealanana","Fianarantsoa I","Fianarantsoa II","Ambalavao","Ambohimahasoa","Ikalamavony","Lalangina","Vohibato","Ambositra","Ambatofinandrahana","Fandriana","Manandriana","Manakara","Vohipeno","Farafangana","Vangaindrano","Midongy-Atsimo","Befotaka","Nosy Varika","Mananjary","Ifanadiana","Toliara I","Toliara II","Amboasary-Atsimo","Ambovombe-Androy","Bekily","Beloha","Tsihombe","Betioky-Atsimo","Ampanihy-Ouest","Ankazoabo","Benenitra","Beroroha","Morombe","Sakaraha","Morondava","Belo sur Tsiribihina","Mahabo","Manja","Miandrivazo","Antsiranana I","Antsiranana II","Ambanja","Ambilobe","Nosy Be","Sambava","Antalaha","Andapa","Vohemar"];
function getMgPlaces(){try{const x=JSON.parse(localStorage.getItem("diamora_custom_places")||"[]");return Array.from(new Set([...DEFAULT_MG_PLACES,...(Array.isArray(x)?x:[])]))}catch{return DEFAULT_MG_PLACES.slice()}}
function addCustomPlace(n){const c=String(n||"").trim();if(!c)return;const p=getMgPlaces();if(!p.some(v=>v.toLowerCase()===c.toLowerCase())){const x=p.filter(v=>!DEFAULT_MG_PLACES.includes(v));x.push(c);localStorage.setItem("diamora_custom_places",JSON.stringify(x))}}
`;
if (!a.includes("DEFAULT_MG_PLACES")) {
  a = placesBlock + "\n" + a;
}

a = a.replace(
  "function newTrip(){if(db.user.role!=='guichet')return toast('Guichetier ihany no mamorona dia.');let today=new Date().toISOString().slice(0,10);modal('Mamorona dia','<form id=\"tf\"><div class=\"formgrid\">",
  "function newTrip(){if(db.user.role!=='guichet')return toast('Guichetier ihany no mamorona dia.');let today=new Date().toISOString().slice(0,10),wp=db.user.workplace||db.user.coop||'',opts=getMgPlaces().map(p=>'<option value=\"'+esc(p)+'\"></option>').join('');modal('Mamorona dia','<form id=\"tf\"><div class=\"formgrid\">"
);

a = a.replace(
  '<div class="field"><label>Fiaingana</label><input name="from" required></div><div class="field"><label>Toerana haleha</label><input name="to" required></div>',
  '<div class="field"><label>Guichetier</label><input name="guichetName" value="\'+esc(db.user.name||\'\')+\'" readonly></div><div class="field"><label>Toerana iaingana</label><input name="from" value="\'+esc(wp)+\'" required></div><div class="field"><label>Toerana haleha (Commune / Distrika)</label><div style="display:flex;gap:6px"><input name="to" id="toinput" list="mgplaceslist" required placeholder="Safidio na soraty" style="flex:1"><button type="button" class="btn small secondary" id="addplacebtn">+ Manampy toerana</button></div><datalist id="mgplaceslist">\'+opts+\'</datalist></div>'
);

a = a.replace(
  "let x=Object.fromEntries(new FormData($('#tf')));",
  "let x=Object.fromEntries(new FormData($('#tf')));x.guichetName=db.user.name||'';if(x.to)addCustomPlace(x.to);"
);

a = a.replace(
  "$('#tripkind').onchange=()=>{",
  "if($('#addplacebtn')){$('#addplacebtn').onclick=()=>{let v=prompt('Ampidiro ny anaran’ny toerana / commune / distrika:');if(v&&v.trim()){addCustomPlace(v.trim());let dl=$('#mgplaceslist');if(dl)dl.innerHTML=getMgPlaces().map(p=>'<option value=\"'+esc(p)+'\"></option>').join('');if($('#toinput'))$('#toinput').value=v.trim();toast('Voaray ny toerana vaovao.')}}};$('#tripkind').onchange=()=>{"
);

// 2. Hanolo ny bookingForm(t,d){...} hatramin'ny fonction manaraka azy
const bfStart = a.indexOf("function bookingForm(t,d){");
if (bfStart >= 0) {
  const afterBf = a.indexOf("\nfunction ", bfStart + 10);
  const newBf = `function bookingForm(t,d){
  let seats=selecting.slice().sort((a,b)=>a-b);
  let neededCount=Math.max(1,seats.length);
  let isPassenger=db.user&&db.user.role==='passenger';
  let defaultFare=+t.fare||0;
  let content='<form id="bf">'+
    '<div class="notice">Seza voafidy: <b id="bfseats">'+seats.join(', ')+'</b> · <span id="bfcount">'+seats.length+'</span> seza</div>'+
    '<div class="formgrid" style="margin-top:12px">'+
      '<div class="field"><label>Isan’ny mpandeha / seza</label><input id="bfqty" name="qty" type="number" min="1" max="'+Math.max(1,t.seats)+'" value="'+neededCount+'"></div>'+
      '<div class="field"><label>Toerana hialana</label><select id="bfstoptype" name="stopType"><option value="directe">Directe</option><option value="tapadalana">Tapadalana</option></select></div>'+
      '<div class="field"><label>Sarandalana (Ar)</label><input id="bffare" name="unitFare" type="number" min="0" value="'+defaultFare+'" readonly></div>'+
      '<div class="field"><label>Fandoavam-bola</label><select id="bfpaymode" name="payMode"><option value="paid_now">Mandoa vola</option><option value="PA">PA (Mandoa rehefa tonga)</option></select></div>'+
      '<div class="field"><label>Vola voaloa (Ar)</label><input id="bfpaid" name="paid" type="number" min="0" value="'+(defaultFare*neededCount)+'"></div>'+
      '<div class="field"><label>Anarana</label><input name="name" value="'+esc(isPassenger?(db.user.name||''):'')+'" required></div>'+
      '<div class="field"><label>Fanampin’anarana</label><input name="surname"></div>'+
      '<div class="field"><label>Laharana finday</label><input name="phone" value="'+esc(isPassenger?(db.user.phone||''):'')+'" required></div>'+
      '<div class="field"><label>CIN (tsy voatery)</label><input name="cin"></div>'+
      '<div class="field"><label>Adiresy (tsy voatery)</label><input name="address"></div>'+
    '</div>'+
    '<div id="bfseatpicker" style="margin-top:12px;display:none"><div class="muted" style="margin-bottom:6px">Safidio ny seza ho an’ny mpandeha rehetra (rehefa feno dia voamarina ho azy):</div><div id="bfseatgrid"></div></div>'+
  '</form>';
  modal('Fiche mpandeha',content,'Hamafiso',async m=>{
    let f=new FormData($('#bf'));
    let name=(f.get('name')+' '+f.get('surname')).trim();
    let phoneValue=normPhone(f.get('phone'));
    if(!name)return toast('Ampidiro ny anaran’ny mpandeha.');
    if(!phoneValue)return toast('Ampidiro ny laharana finday.');
    let finalSeats=seats.slice();
    let targetQty=Math.max(1,+f.get('qty')||finalSeats.length||1);
    if(finalSeats.length!==targetQty)return toast('Safidio aloha ny seza '+targetQty+' ao amin’ny seza.');
    let stopType=f.get('stopType')||'directe';
    let unitFare=Math.max(0,+f.get('unitFare')||0);
    let payMode=f.get('payMode')||'paid_now';
    let totalAmount=unitFare*finalSeats.length;
    let paidVal=payMode==='PA'?0:Math.max(0,+f.get('paid')||0);
    let statusVal=isPassenger?'pending':'confirmed';
    t.bookings=t.bookings||[];
    t.bookings.push({
      id:'B-'+Date.now()+'-'+Math.floor(Math.random()*900+100),
      name,phone:phoneValue,seat:finalSeats,count:finalSeats.length,
      stopType,unitFare,totalAmount,payMode,paid:paidVal,
      cin:String(f.get('cin')||'').trim(),address:String(f.get('address')||'').trim(),
      bookedBy:(db.user&&db.user.role==='guichet')?db.user.name:'',
      status:statusVal,createdAt:new Date().toISOString()
    });
    save();
    if(m&&m.close)m.close();
    if(d&&d.close)d.close();
    render();
    toast(isPassenger?'Nalefa ny fangatahana famandrihana. Miandry fankatoavana avy amin’ny guichetier.':'Voamarina ny famandrihana seza '+finalSeats.join(', ')+'.');
  });
  const syncFormUI=()=>{
    let stopType=$('#bfstoptype').value,fareInput=$('#bffare'),payMode=$('#bfpaymode').value,paidInput=$('#bfpaid'),qty=Math.max(1,+$('#bfqty').value||1);
    if(stopType==='tapadalana')fareInput.readOnly=false;
    else{fareInput.readOnly=true;fareInput.value=defaultFare;}
    let uFare=Math.max(0,+fareInput.value||0);
    if(payMode==='PA'){paidInput.value=0;paidInput.disabled=true;}
    else{paidInput.disabled=false;paidInput.value=uFare*qty;}
    $('#bfseats').textContent=seats.join(', ');
    $('#bfcount').textContent=seats.length;
  };
  const renderMultiSeatPicker=()=>{
    let qty=Math.max(1,+$('#bfqty').value||1),box=$('#bfseatpicker'),grid=$('#bfseatgrid');
    if(qty<=1){box.style.display='none';return;}
    box.style.display='block';
    let occ=occupiedMap(t),cells=[];
    for(let n=1;n<=t.seats;n++){
      let taken=!!occ[n],picked=seats.includes(n);
      cells.push('<button type="button" class="seat '+(taken?'taken':picked?'picked':'free')+'" '+(taken?'disabled':'')+' data-pickseat="'+n+'">'+n+'</button>');
    }
    grid.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">'+cells.join('')+'</div>';
    Array.from(grid.querySelectorAll('[data-pickseat]')).forEach(btn=>{
      btn.onclick=()=>{
        let n=+btn.dataset.pickseat;
        if(seats.includes(n))seats=seats.filter(x=>x!==n);
        else{if(seats.length>=qty)seats.shift();seats.push(n);}
        seats.sort((a,b)=>a-b);selecting=seats.slice();
        syncFormUI();renderMultiSeatPicker();
        if(seats.length===qty&&qty>1){let okBtn=$('#modalok');if(okBtn&&!okBtn.disabled)okBtn.click();}
      };
    });
  };
  $('#bfstoptype').onchange=syncFormUI;$('#bffare').oninput=syncFormUI;$('#bfpaymode').onchange=syncFormUI;
  $('#bfqty').onchange=()=>{let q=Math.max(1,+$('#bfqty').value||1);if(seats.length>q)seats=seats.slice(0,q);selecting=seats.slice();syncFormUI();renderMultiSeatPicker();};
  syncFormUI();renderMultiSeatPicker();
}`;
  a = a.slice(0, bfStart) + newBf + (afterBf >= 0 ? a.slice(afterBf) : "");
}

fs.writeFileSync("app.js", a, "utf8");
console.log("Voapetraka madio ny newTrip sy bookingForm.");
