const fs = require("fs");
const path = require("path");

// SVG avo lenta sary Taxi-brousse (Minibus Sprinter malagasy miaraka amin'ny entana eo ambony tafo sy marika DiaMora)
const svgTaxiBrousse = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f5132"/>
      <stop offset="100%" stop-color="#198754"/>
    </linearGradient>
    <linearGradient id="busBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#e2e8f0"/>
    </linearGradient>
    <linearGradient id="stripeGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#fbbf24"/>
    </linearGradient>
  </defs>

  <!-- Fototra boribory -->
  <rect x="16" y="16" width="480" height="480" rx="108" fill="url(#bgGrad)"/>
  <circle cx="256" cy="235" r="185" fill="#ffffff" fill-opacity="0.08"/>

  <!-- Lalana RN -->
  <rect x="44" y="378" width="424" height="18" rx="9" fill="#062c1c"/>
  <rect x="92" y="385" width="48" height="4" rx="2" fill="#fbbf24"/>
  <rect x="184" y="385" width="48" height="4" rx="2" fill="#fbbf24"/>
  <rect x="276" y="385" width="48" height="4" rx="2" fill="#fbbf24"/>
  <rect x="368" y="385" width="48" height="4" rx="2" fill="#fbbf24"/>

  <!-- Entana eo ambony tafo (porte-bagages taxi-brousse) -->
  <rect x="115" y="142" width="235" height="10" rx="4" fill="#334155"/>
  <rect x="128" y="114" width="66" height="28" rx="6" fill="#d97706"/>
  <rect x="202" y="118" width="58" height="24" rx="5" fill="#0284c7"/>
  <rect x="268" y="112" width="68" height="30" rx="6" fill="#dc2626"/>
  <line x1="120" y1="126" x2="342" y2="126" stroke="#fde68a" stroke-width="3"/>

  <!-- Vatan'ny Taxi-brousse -->
  <path d="M88 182 C88 164 102 152 120 152 L346 152 C368 152 384 164 394 184 L424 244 C430 256 432 268 432 282 L432 332 C432 344 422 354 410 354 L98 354 C86 354 78 344 78 332 L78 202 C78 190 82 184 88 182 Z" fill="url(#busBody)"/>

  <!-- Tsipika lokon'ny koperativa -->
  <path d="M78 272 L432 272 L432 294 L78 294 Z" fill="url(#stripeGold)"/>
  <path d="M78 294 L432 294 L432 306 L78 306 Z" fill="#dc2626"/>

  <!-- Fitrahan'ny mpandeha sy mpamily -->
  <rect x="100" y="174" width="52" height="54" rx="8" fill="#1e293b"/>
  <rect x="164" y="174" width="56" height="54" rx="8" fill="#1e293b"/>
  <rect x="232" y="174" width="56" height="54" rx="8" fill="#1e293b"/>
  <rect x="300" y="174" width="44" height="54" rx="8" fill="#1e293b"/>
  <path d="M356 174 L384 174 L410 228 L356 228 Z" fill="#0f172a"/>

  <!-- Jiro aloha sy aoriana -->
  <rect x="414" y="306" width="18" height="22" rx="5" fill="#fef08a"/>
  <rect x="78" y="306" width="12" height="24" rx="4" fill="#ef4444"/>

  <!-- Kodiarana -->
  <circle cx="152" cy="354" r="34" fill="#0f172a"/>
  <circle cx="152" cy="354" r="16" fill="#94a3b8"/>
  <circle cx="152" cy="354" r="6" fill="#1e293b"/>

  <circle cx="358" cy="354" r="34" fill="#0f172a"/>
  <circle cx="358" cy="354" r="16" fill="#94a3b8"/>
  <circle cx="358" cy="354" r="6" fill="#1e293b"/>

  <!-- Soratra DiaMora -->
  <text x="256" y="454" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="44" fill="#ffffff" letter-spacing="2">DiaMora</text>
</svg>`;

fs.writeFileSync("icon-taxibrousse.svg", svgTaxiBrousse, "utf8");
for (const sub of ["public", "www", "dist"]) {
  if (fs.existsSync(sub)) {
    fs.writeFileSync(path.join(sub, "icon-taxibrousse.svg"), svgTaxiBrousse, "utf8");
  }
}

// Apetraka ho favicon ao amin'ny index.html
for (const htmlPath of ["index.html", path.join("public", "index.html"), path.join("www", "index.html")]) {
  if (fs.existsSync(htmlPath)) {
    let html = fs.readFileSync(htmlPath, "utf8");
    if (html.includes('rel="icon"')) {
      html = html.replace(/<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*>/i, '<link rel="icon" type="image/svg+xml" href="icon-taxibrousse.svg">');
    } else {
      html = html.replace(/<\/head>/i, '  <link rel="icon" type="image/svg+xml" href="icon-taxibrousse.svg">\n</head>');
    }
    fs.writeFileSync(htmlPath, html, "utf8");
  }
}

// Ampidirina ao amin'ny manifest.json raha misy
for (const mf of ["manifest.json", path.join("public", "manifest.json"), path.join("www", "manifest.json")]) {
  if (fs.existsSync(mf)) {
    try {
      const data = JSON.parse(fs.readFileSync(mf, "utf8"));
      data.icons = [
        { src: "icon-taxibrousse.svg", sizes: "192x192 512x512 any", type: "image/svg+xml", purpose: "any maskable" }
      ];
      fs.writeFileSync(mf, JSON.stringify(data, null, 2), "utf8");
    } catch (_) {}
  }
}

console.log("OK_TAXIBROUSSE_SVG_CREATED");
