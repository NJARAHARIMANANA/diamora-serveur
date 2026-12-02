const fs = require("fs");
const cfgPath = "capacitor.config.json";
const cfg = fs.existsSync(cfgPath) ? JSON.parse(fs.readFileSync(cfgPath, "utf8")) : {
  appId: "mg.diamora.app",
  appName: "DiaMora",
  webDir: "www"
};
if (cfg.server) {
  delete cfg.server.url;
  if (Object.keys(cfg.server).length === 0) delete cfg.server;
}
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n", "utf8");
console.log(fs.readFileSync(cfgPath, "utf8"));
