const fs = require("fs");

const files = ["app.js", "server.js", "admin.js", "admin.html", "index.html"];
const map = [
  ["â†’", "→"],
  ["Â·", "·"],
  ["Ã—", "×"],
  ["â€¦", "…"],
  ["â€“", "–"],
  ["â€”", "—"],
  ["â€™", "’"],
  ["â€˜", "‘"],
  ["â€œ", "“"],
  ["â€", "”"],
  ["ðŸ‘‹", "👋"],
  ["â„¢", "™"],
  ["Ã©", "é"],
  ["Ã¨", "è"],
  ["Ãª", "ê"],
  ["Ã ", "à"],
  ["Ã´", "ô"],
  ["Ã§", "ç"],
  ["Ã®", "î"],
  ["Ã¯", "ï"],
  ["Ã¹", "ù"]
];

for (const f of files) {
  if (!fs.existsSync(f)) continue;
  let s = fs.readFileSync(f, "utf8");
  for (const [bad, good] of map) {
    s = s.split(bad).join(good);
  }
  fs.writeFileSync(f, s, "utf8");
  console.log("Voadio:", f);
}
