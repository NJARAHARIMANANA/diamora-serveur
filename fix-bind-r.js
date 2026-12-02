const fs = require("fs");
let a = fs.readFileSync("app.js", "utf8");

// 1. Soloina ny r==='guichet' ao anatin'ny data-occupied handler mba tsy hiteraka ReferenceError: r is not defined
a = a.replace(
  "let approveBtn=(r==='guichet'&&b.status==='pending')",
  "let approveBtn=((db.user&&db.user.role)==='guichet'&&b.status==='pending')"
);

// 2. Amboarina ny bindModalSeats mba hampiasa Array.from(document.querySelectorAll(...))
a = a.replace(
  /function bindModalSeats\([^\)]*\)\{[\s\S]*?\nfunction /,
  `function bindModalSeats(t,d){
  Array.from(document.querySelectorAll('#modal [data-seat]')).forEach(el=>{
    el.onclick=()=>{
      let n=+el.dataset.seat;
      if(selecting.includes(n))selecting=selecting.filter(x=>x!==n);
      else selecting.push(n);
      selecting.sort((x,y)=>x-y);
      bookingForm(t,d);
    };
  });
}

function `
);

fs.writeFileSync("app.js", a, "utf8");
console.log("Vita ny fanamboarana bindModalSeats sy r.");
