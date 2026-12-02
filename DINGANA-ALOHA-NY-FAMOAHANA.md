# Dingana sisa alohan’ny famoahana ho an’ny besinimaro

## Efa tafiditra amin’ny MVP

- Interface PWA mifanaraka amin’ny finday sy ordinatera.
- Login amin’ny laharana finday sy mot de passe; scrypt password hashing ao amin’ny server.
- Fisakanana laharana finday miverina misoratra; kaontin’ny chauffeur mifamatotra amin’ny fiara.
- Tahiry JSON maharitra sy API mitaky session cookie HttpOnly.
- Fanavahana andraikitra sy koperativa; seza tsy omena indroa amin’ny server.
- Fampidirana réservation ataon’ny guichetier ihany; lisitra read-only ho an’ny chauffeur.
- Fiarovana amin’ny fampisehoana ny anaran’ny mpandeha sy laharany amin’ny mpandeha hafa.
- Fiche colis, sary, satan’ny dia, fanarahana ary fanamarinana izay afaka manova.
- Kajy vola voaray, vola sisa/averina ary anjara guichetier.
- Fitsipika 6 réservation voamarina/45 andro sy fe-potoana andrana 90 andro.
- Fangatahana licence, config Mobile Money ary API admin hanamafisana licence amin’ny tanana.
- Famelombelomana data isaky ny 30 segondra rehefa misokatra ny kaonty server.

## Fanamarinana amin’izao

- Ny kaonty **Demo** dia natao hijerena ny interface fotsiny; mijanona amin’ilay fitaovana nampidirana azy ny angona. Mampiasà kaonty tena izy raha ilaina ny fifampizarana amin’ny finday hafa.
- Hita tamin’ny fanamarinana ny server mandeha izao fa tsy mbola napetraka ny `DIAMORA_ADMIN_TOKEN` (valiny 503). Nampidirina tao amin’ny kinova nohavaozina ny fanalahidy kisendrasendra ho an’ny fampiasana andrana eo an-toerana; miseho ao amin’ny varavarankelin’ny server izany rehefa averina alefa. Ho an’ny hosting production dia tsy maintsy apetraka misaraka ho tsiambaratelo izy.
- Manomboka amin’ny datin’ny fankatoavan’ny koperativa ny 90 andro andrana. Mila averina alefa ny server vao mihatra amin’ny dingana efa mandeha ilay fanitsiana.
- Mbola tsy tafiditra ny SMS/OTP sy ny Mobile Money mandeha ho azy; ilaina ny mpanome tolotra sy ny kaonty ofisialy.

## Ilaina amin’ny famoahana tena izy

1. **Hosting sy fiarovana:** mametraha amin’ny server HTTPS, arovy ny secrets, backup, log/monitoring ary famerana ny fangatahana login. Aza mampiasa HTTP amin’ny tambajotra ho an’ny mpanjifa.
2. **Tahiry angona:** soloy PostgreSQL na tahiry tantanana ny JSON, miaraka amin’ny backup sy transaction ho an’ny famandrihana seza.
3. **OTP SMS:** misafidiana mpanome tolotra SMS eto Madagasikara; ampifandraiso ny kaody fanamarinana amin’ny famoronana kaonty, fanovana laharana ary famerenana mot de passe.
4. **Mobile Money:** fidio ny opérateur sy kaonty ofisialy; rehefa misy API dia ampiasao webhook/signature. Raha fanamarinana tanana, ferana ny admin access ary tehirizo ny audit trail.
5. **Famoahana licence:** ny admin endpoint dia mila DIAMORA_ADMIN_TOKEN matanjaka sy miafina. Manamafy fandoavana mandritra ny 30 andro amin’ny alalan’ny fangatahana iray izy.
6. **Fiarovana sary/PII:** mametraha fitahirizana sary voaaro, politika famafana, fanekena mazava ary fe-potoana fitazonana selfie/CIN/adiresy.
7. **Fitsapana eny ifotony:** andramo amin’ny guichet sy chauffeur tena izy, finday samihafa, tambajotra malemy ary famandrihana seza miaraka.
8. **PWA na app teratany:** apetraho amin’ny HTTPS mba hahafahan’ny finday hafa mametraka PWA. Raha APK Play Store no ilaina dia mila build Android sy famoahana misaraka.

## Admin licence

Ny POST /api/admin/activate-license dia manaiky x-admin-token avy amin’ny environment variable DIAMORA_ADMIN_TOKEN, laharana finday, isan’andro (30 raha tsy voalaza), ary optional request ID. Ny app browser dia tsy mahazo mahita ilay token. Fampandehanana amin’ny tanana izany; tsy manamarina Mobile Money ho azy.

Amin’ny rohy Quick Tunnel dia ampiasao `Manomboka-HTTPS.bat` mba hampiasa cookie Secure. Ho an’ny andrana eo an-toerana dia `Manomboka.bat` no ampiasaina.
