# Fametrahana sy fitantanana DiaMora

## Fanokafana eo an-toerana

Manomboka.bat dia manokatra ny server amin’ny solosaina misy azy. Ny kaonty amin’ny navigateur iray ihany no mahita ilay server eo an-toerana. Raha hampiasa amin’ny finday maro dia mila apetraka amin’ny hosting HTTPS; aza alefa amin’ny Wi‑Fi amin’ny HTTP satria misy selfie sy mombamomba manokana.

Ny tahiry dia ao amin’ny data/store.json. Ataovy kopia tsy tapaka izy io. Aza alefa amin’ny email na apetraka amin’ny toerana ampahibemaso.

## Fikirana Mobile Money

Apetraho ao amin’ny PowerShell alohan’ny hanombohana ny server ny sanda ofisialy nomen’ny koperativa:

    $env:MOBILE_MONEY_OPERATOR = 'Anaran’ny opérateur'
    $env:MOBILE_MONEY_ACCOUNT = 'Kaonty ofisialy'
    $env:DIAMORA_SUBSCRIPTION_PRICE = 'Vidiny amin’ny Ariary'
    $env:DIAMORA_SUPPORT_PHONE = '261xxxxxxxxx'
    $env:DIAMORA_ADMIN_TOKEN = 'Tsiambaratelo lava noforonin’ny tompon’andraikitra'
    $env:COOKIE_SECURE = '1'

Avy eo alefaso amin’io PowerShell io ny Manomboka.bat. COOKIE_SECURE=1 dia ampiasaina rehefa HTTPS ihany; amin’ny localhost HTTP dia avelao tsy hapetraka.

## Fankatoavana kaonty mpiasa

Ny mpandeha dia afaka mamorona kaonty avy hatrany. Ny guichetier sy chauffeur kosa miandry fanamarinana ataon’ny koperativa. Tsy maintsy manamarina ny maha-mpikambana, selfie ary laharan’ny fiara ny tompon’andraikitra.

Sokafy ny http://localhost:8080/admin.html ary ampidiro ny DIAMORA_ADMIN_TOKEN. Asehon’ilay pejy ireo kaonty mpiasa sy fandoavana miandry. Ny admin no mijery ny selfie, koperativa ary fiara, dia mankato amin’ny bokotra. Ny fankatoavana no manomboka ny andrana maimaim-poana 90 andro. Ny API GET /api/admin/pending sy POST /api/admin/approve-account dia azo ampiasaina koa amin’ny fitaovana admin. Samy mitaky x-admin-token izy ireo.

### Ho an’ny fampiasana andrana eo an-toerana

Raha tsy nomena `DIAMORA_ADMIN_TOKEN` ny server ary tsy `NODE_ENV=production`, dia mamorona fanalahidy kisendrasendra izy rehefa manomboka, ary asehony ao amin’ny varavarankelin’ny server. Adikao avy eo ilay fanalahidy ary ampidiro ao amin’ny pejy admin. Miova ilay fanalahidy rehefa averina alefa ny server. Aza zaraina amin’ny mpampiasa hafa.

### Ho an’ny famoahana tena izy

Farito mialoha ny `DIAMORA_ADMIN_TOKEN` ho tsiambaratelo amin’ny tontolon’ny hosting. Aza avela hamorona na hampiseho fanalahidy andrana ny server production.

## Fanamarinana fandoavana licence

Ny app dia mandray reference sy vola ka mamorona fangatahana miandry. Hita ao amin’ny pejy admin izany. Rehefa voamarina amin’ny Mobile Money ilay vola, tsindrio ny bokotra fanamarinana ary ampidiro ny faharetan’ny licence. Ny admin endpoint dia tsy azo antsoina avy amin’ny interface mpampiasa; tazomy miafina ny token.

Ny SMS/WhatsApp fanamarinana kaonty sy ny Mobile Money webhook dia mbola tsy tafiditra. Mampiasà SMS provider ofisialy sy API ara-dalàna alohan’ny hamoahana amin’ny tena mpampiasa.
