# DiaMora — prototype PWA sy API

Ity fonosana ity dia misy app finday (PWA), server/API Node.js, tahiry JSON maharitra, ary drafitra momba ny fizotry ny asa.

## Manomboka amin’ny Windows

1. Esory ao anaty ZIP ho lahatahiry iray ny rakitra.
2. Tsindrio indroa ny **Manomboka.bat**.
3. Sokafy amin’ilay solosaina ny http://localhost:8080.
4. Midira amin’ny bokotra demo na mamoròna kaonty andrana.

Mila Node.js ilay solosaina. Ny kaonty demo dia tahiry eo an-toerana fotsiny. Ny kaonty vaovao dia voatahiry ao amin’ny server sy ao amin’ny lahatahiry data/store.json. Ny mpandeha dia afaka miditra rehefa misoratra; ny kaontin’ny chauffeur dia misokatra avy hatrany, fa ny guichetier ihany no miandry fankatoavan’ny Admin.

## Fampiasana sy fifampizarana

- Ny kaonty sy ny mot de passe dia voatahiry amin’ny server; ny mot de passe dia hash-na amin’ny scrypt.
- Ny laharana finday dia tokana, ary voamarina amin’ny endrika isa ihany ka tsy miankina amin’ny elanelana na marika plus.
- Ny guichetier no mamorona dia, mampiditra sy manamarina réservation, manova/fanafoana seza ary manoratra colis. Ny kaontiny dia mila fankatoavan’ny Admin rehefa avy nijery ny antontan-taratasy.
- Ny chauffeur dia misoratra amin’ny CIN recto/verso, permis, koperativa, laharan’ny fiara, sarin’ny fiara ary selfie; afaka miditra avy hatrany izy. Mahita dia sy lisitra mifandray amin’ny fiarany izy, vakiana ihany ny réservation.
- Ny mpandeha dia mahita seza malalaka sy ny colis nalefany, fa tsy mahita ny anaran’ny mpandeha hafa.
- Maka vaovao vaovao avy amin’ny server isaky ny 30 segondra ny app rehefa misokatra amin’ny kaonty server.
- Seza iray tsy azo omena olona roa amin’ny alalan’ny API. Aseho ny sarandalana, vola voaray, vola sisa/averina ary anjara guichetier.
- Ny mpandefa colis no tompon’andraikitra amin’ny sarany. Hita ny satan’ny fitaterana; ny chauffeur colis nahazo alalana no afaka manavao izany.
- Ny fitsipika 6 réservation voamarina ao anatin’ny 45 andro dia ampiharina amin’ny server.

## Fampidirana Mobile Money

Tsy nomena tao amin’ny resaka ny kaonty sy ny sarany ofisialy, ka tsy namorona laharana fandoavana aho. Azon’ny mpitantana apetraka ho environment variables alohan’ny hanombohana ny server:

- MOBILE_MONEY_OPERATOR
- MOBILE_MONEY_ACCOUNT
- DIAMORA_SUBSCRIPTION_PRICE
- DIAMORA_SUPPORT_PHONE — laharana iraisam-pirenena isa ihany, ohatra manomboka amin’ny 261
- DIAMORA_ADMIN_TOKEN — tsiambaratelo lava ho an’ny tompon’andraikitra

Rehefa voapetraka ireo, dia hiseho ao amin’ny pejin’ny licence ny kaonty sy ny sarany. Mandefa fangatahana miaraka amin’ny vola sy référence ny mpampiasa; tsy manokatra licence ho azy ilay fangatahana. Rehefa voamarina ny fandoavana, ny admin token no ampiasaina amin’ny API /api/admin/activate-license hamelomana licence. Aza ampidirina ao amin’ny navigateur na zaraina amin’ny mpampiasa ny admin token.

Ny rohy WhatsApp dia miseho raha voapetraka ny laharana fanohanana. Tsy mandefa SMS na WhatsApp mandeha ho azy ilay prototype.

## Zava-dehibe alohan’ny fampiasana tena izy

Ity dia kinova MVP andrana. Tsy mbola misy OTP/SMS provider, fandefasana WhatsApp mandeha ho azy, Mobile Money API, hosting HTTPS, na app teratany Android/iOS. Ny tahiry JSON dia mety amin’ny demo kely; tokony hafindra amin’ny tahiry angona tantanana sy backup mandeha ho azy alohan’ny fampiasana amin’ny koperativa.

Aza mampiditra CIN na angona tena saropady amin’ny demo. Ataovy backup ny data/store.json; io no mitahiry kaonty, selfie, dia, réservation ary colis. Pejy admin: http://localhost:8080/admin.html. Mila DIAMORA_ADMIN_TOKEN izy io. Vakio koa ny DINGANA-ALOHA-NY-FAMOAHANA.md sy FAMETRAHANA-ADMIN.md.

## HTTPS amin’ny finday (rohy vonjimaika)

1. Sintomy ny `cloudflared` ho an’ny Windows 64-bit amin’ny [rohy ofisialy Cloudflare](https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe).
2. Tehirizo ao amin’ny `work/cloudflared.exe` eo amin’ny lahatahiry fototry ny tetikasa ilay rakitra.
3. Alefaso ny `Manomboka.bat` raha mbola tsy mandeha ny app.
4. Alefaso ny `Sokafy-HTTPS.bat`, ary ampidiro ny email nomena alalana. Adikao ny rohy HTTPS aseho ary sokafy amin’ny finday. Mila PIN alefan’i Cloudflare amin’io email io ny fidirana.

Rohy andrana vonjimaika ity: miova isaky ny fanombohana, ary tsy maintsy mandeha sy mifandray amin’ny Internet foana ny solosaina. Atsaharo amin’ny `Ctrl+C`.

Amin’ny rohy HTTPS vonjimaika dia ampiasao `Manomboka-HTTPS.bat` fa tsy `Manomboka.bat`. Mamoaka fanalahidy admin kisendrasendra ho an’ny andrana ao amin’ny varavarankelin’ny server izy; tazomy manokana izany.
