const fs = require("fs");
const lines = fs.readFileSync("app.js", "utf8").split(/\r?\n/);
lines.forEach((l, i) => {
  if (/fermer|retour|valider|close|back|submit|action\s*=|b\.onclick/i.test(l)) {
    console.log((i + 1) + ": " + l.slice(0, 180));
  }
});
