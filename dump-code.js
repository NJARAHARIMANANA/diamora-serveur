const fs = require("fs");
const path = require("path");

const files = ["index.html", "app.js", "styles.css", "sw.js", "manifest.json", "server.js"];
const outPath = path.join(process.cwd(), "diamora-code-dump.txt");
const chunks = [];

for (const f of files) {
  const full = path.join(process.cwd(), f);
  if (fs.existsSync(full)) {
    const content = fs.readFileSync(full, "utf8");
    const lines = content.split(/\r?\n/).length;
    chunks.push(
      "================================================================================\n" +
      "FILE: " + f + " (" + lines + " lines)\n" +
      "================================================================================\n" +
      content + "\n"
    );
  }
}

fs.writeFileSync(outPath, chunks.join("\n"), "utf8");
console.log("Voatahiry ao amin'ny:", outPath);
