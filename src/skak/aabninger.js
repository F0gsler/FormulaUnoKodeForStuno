// Skakåbningerne. Hvert træk står på sin egen linje som "træk | forklaring", hvid først.
// Træk skrives med engelske bogstaver: N springer, B løber, R tårn, Q dronning, K konge, O-O rokade.
const linje = (navn, intro, t) => ({ navn, intro, traek: t.trim().split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }) });

export const AABNINGER = [
{ id: 'london', navn: 'London-systemet', hvid: true, kort: 'Den samme solide opstilling næsten hver gang. God til at begynde med.',
  hvorfor: 'I London bygger du næsten den samme stilling, uanset hvad sort gør. Du skal lære en plan i stedet for en masse varianter, og din konge står sikkert.',
  plan: ['Bønder på d4, e3 og c3 som en trekant, og løberen **uden for** den på f4.', 'Springerne på f3 og d2, den anden løber på d3.', 'Springeren til e5, og så angreb mod kongen.'],
  pas: 'Flyt løberen ud på f4, **før** du spiller e3. Ellers er den låst inde bag dine egne bønder.',
  linjer: [
linje('Sådan spiller du den', 'Hvid bygger sin trekant af bønder og gør klar til angreb på kongefløjen.', `
d4 | Hvid tager plads i midten og åbner for løberen på c1. Bonden er dækket af dronningen fra starten.
d5 | Sort gør det samme, så hvid ikke kan få både d4 og e4.
Bf4 | Trækket, der gør det til London. Løberen kommer ud, før bonden på e3 lukker døren bag den.
Nf6 | Sort udvikler en springer og holder øje med e4.
e3 | Støtter d4 og åbner for den anden løber. Trekanten begynder at tage form.
e6 | Solidt, men nu er sorts løber på c8 lukket inde. Det er den fejl, hvid undgik.
Nf3 | En springer hører til mod midten. Herfra kan den senere hoppe til e5.
c5 | Sort angriber d4 fra siden. Det er sorts vigtigste modspil.
c3 | Slår sort på d4, kan hvid slå igen med en bonde og beholde sin midte. Trekanten er færdig.
Nc6 | Endnu en angriber på d4. Hvid har nok forsvarere.
Nbd2 | Den anden springer går til d2 og ikke c3, hvor bonden står. Den støtter e4 og springeren på f3.
Bd6 | Sort vil bytte hvids gode løber af.
Bg3 | Hvid lader sort bytte. Slår sort på g3, slår hvid med h-bonden og får en åben linje til tårnet.
O-O | Sort får kongen i sikkerhed.
Bd3 | Løberen peger mod h7, lige ved siden af sorts konge.
b6 | Sort vil have sin sidste løber ud på b7.
Ne5 | Springeren når sit drømmefelt. Den er svær at jage væk, for f-bonden er på vej til at støtte den.
Bb7 | Sorts løber kommer i spil på den lange diagonal.
f4 | Springeren står nu fast som en klippe. Planen er dronningen til f3 og angreb mod kongen.`),
linje('Sådan forsvarer sort sig', 'Løberen har forladt b2. Sort angriber derfor netop dér med dronningen.', `
d4 | Hvid begynder som altid.
d5 | Sort holder igen i midten.
Bf4 | Løberen er ude, men nu er der ingen til at passe på b2. Husk det.
Nf6 | Udvikling først. Springeren dækker også d5, og det får betydning om lidt.
e3 | Hvid bygger sin trekant.
c5 | Med det samme! Sort angriber midten, før hvid er færdig, og åbner vejen til b6 for dronningen.
c3 | Hvid støtter d4.
Nc6 | Mere pres på d4.
Nf3 | Hvid udvikler sig normalt.
Qb6 | Pointen: dronningen rammer b2, som løberen ikke længere passer på.
Qb3 | Hvid dækker b2 og tilbyder at bytte dronninger.
c4 | Sort bytter ikke, men vinder plads og jager dronningen.
Qc2 | Dronningen skal flytte og stadig dække b2.
Bf5 | En fin pointe. Slår hvid løberen, slår sorts dronning på b2 og vinder tårnet i hjørnet.
Qc1 | Hvid må nøjes med at gå baglæns. Dronningen står dårligt her.
e6 | Sort har fået sin løber ud først og står godt. Næste skridt er bonden til b5 og fremstød på dronningefløjen.`)] },

{ id: 'italiensk', navn: 'Italiensk åbning', hvid: true, kort: 'Brikkerne hurtigt ud, sigt mod f7 og rokér. Klassisk skak.',
  hvorfor: 'Den italienske åbning følger alle de gode råd: bonde i midten, springer og løber ud og kongen i sikkerhed. Løberen på c4 sigter mod f7, det svageste felt hos sort, fordi kun kongen dækker det.',
  plan: ['Udvikl springer og løber, og rokér tidligt.', 'Støt midten med c3 og d3.', 'Før springeren fra b1 over d2 og f1 til g3, og spil d4, når du er klar.'],
  pas: 'Spring ikke ud i et angreb på f7 med to brikker, før resten er med. Er sort vågen, mister du bare tid.',
  linjer: [
linje('Sådan spiller du den', 'Den rolige version, hvor begge får brikkerne ud, før kampen begynder.', `
e4 | Tager midten og åbner for både løber og dronning.
e5 | Sort tager sin del af midten.
Nf3 | Udvikler en brik **og** angriber bonden på e5. To ting i ét træk er altid godt.
Nc6 | Sort dækker e5 og udvikler sig samtidig.
Bc4 | Den italienske løber. Den kigger gennem d5 mod f7.
Bc5 | Sort gør det samme og kigger mod f2.
c3 | Gør klar til at spille d4. Bonden giver også løberen et hul at trække sig tilbage til.
Nf6 | Sort angriber e4.
d3 | Dækker e4 roligt. Hvid har tid og behøver ikke skynde sig.
d6 | Sort dækker e5 og åbner for løberen på c8.
O-O | Kongen i sikkerhed, og tårnet kommer med.
O-O | Det samme hos sort.
Re1 | Tårnet støtter e4 og gør f1 ledig til en springer.
a6 | Sort giver sin løber et sted at gemme sig på a7.
Bb3 | Hvid flytter løberen væk, før den bliver jaget med bonden til b5.
Ba7 | Sorts løber er også i sikkerhed og holder diagonalen.
h3 | Forhindrer, at en løber eller springer går til g4 og generer springeren på f3.
h6 | Sort gør det samme mod g5.
Nbd2 | Rejsen begynder: herfra til f1 og videre til g3, tæt på sorts konge. Bagefter er det tid til d4.`),
linje('Sådan forsvarer sort sig', 'Sort spiller springeren ud først. Hvid kan angribe f7 med det samme, og det skal man kende svaret på.', `
e4 | Hvid begynder i midten.
e5 | Sort svarer igen.
Nf3 | Angriber e5.
Nc6 | Dækker e5.
Bc4 | Løberen sigter mod f7.
Nf6 | Det aktive svar. Sort angriber e4 i stedet for at spejle hvid.
Ng5 | Springer og løber angriber f7 sammen. Det ser farligt ud.
d5 | Det eneste gode svar: sort lukker løberens diagonal med en bonde.
exd5 | Hvid slår.
Na5 | Slå ikke igen med springeren! Så ofrer hvid sin springer på f7, og kongen bliver trukket ud. Her angriber sort løberen i stedet.
Bb5+ | Hvid redder løberen med skak.
c6 | Sort blokerer og byder en bonde for at komme hurtigt i gang.
dxc6 | Hvid tager bonden.
bxc6 | Nu er løberen angrebet igen.
Be2 | Løberen må hjem. Det er tredje gang, den flytter.
h6 | Springeren bliver også jaget.
Nf3 | Hjem igen.
e4 | Og jaget en gang til! Hvid har en bonde mere, men alle sorts træk udvikler eller truer.
Ne5 | Springeren finder et felt i midten.
Bd6 | Sort udvikler med en trussel. For én bonde har sort fået fart og åbne linjer, og det er en fair handel.`)] },

{ id: 'spansk', navn: 'Spansk åbning', hvid: true, kort: 'Langsomt pres på bonden på e5. En af de ældste og bedste.',
  hvorfor: 'Den spanske åbning ligner den italienske, men løberen går til b5 og lægger pres på den springer, der dækker e5. Hvid vinder ikke noget med det samme, men sort skal passe på i mange træk.',
  plan: ['Hold presset på c6 og e5.', 'Rokér, og støt e4 med tårnet.', 'Spil c3 og derefter d4, så du får to bønder i midten.'],
  pas: 'Du kan ikke bare slå på c6 og tage bonden på e5. Sorts dronning går til d4 og får bonden igen.',
  linjer: [
linje('Sådan spiller du den', 'Hovedvejen, som stormestre har spillet i over hundrede år.', `
e4 | Midten først.
e5 | Sort svarer igen.
Nf3 | Angriber e5.
Nc6 | Dækker e5.
Bb5 | Den spanske løber. Den presser springeren, som er bonden på e5's eneste forsvarer.
a6 | Sort spørger løberen: slår du, eller går du?
Ba4 | Hvid beholder løberen og presset.
Nf6 | Udvikler og angriber e4.
O-O | Hvid lader bonden på e4 stå. Tager sort den, kommer tårnet til e1 med fart på.
Be7 | Sort gør klar til rokade og lukker e-linjen foran kongen.
Re1 | Nu er e4 dækket, og truslen om at vinde bonden på e5 er blevet ægte.
b5 | Derfor jager sort løberen nu.
Bb3 | Løberen får en ny god diagonal mod f7.
d6 | Sort dækker e5 solidt.
c3 | Gør klar til d4 og giver løberen et felt på c2.
O-O | Sorts konge er i sikkerhed.
h3 | Et lille, vigtigt træk: uden det ville løberen til g4 genere springeren, der skal støtte d4. Næste træk er d4.`),
linje('Sådan forsvarer sort sig', 'Berlinermuren: enkel, solid og svær at knække.', `
e4 | Hvid begynder.
e5 | Sort tager midten.
Nf3 | Angriber e5.
Nc6 | Dækker e5.
Bb5 | Den spanske løber.
Nf6 | Berlinerforsvaret. Sort ignorerer presset og angriber selv e4.
O-O | Hvid rokerer og lader e4 stå.
Nxe4 | Sort tager den. Det er sikkert, når man kender næste træk.
Re1 | Tårnet angriber springeren, og bag den står e5.
Nd6 | Springeren går tilbage og angriber løberen på b5.
Nxe5 | Hvid får sin bonde igen.
Be7 | Sort lukker e-linjen, så kongen ikke kommer i klemme. Det er det vigtigste træk her.
Bf1 | Løberen går hjem. Det ser sært ud, men her er den i sikkerhed.
Nxe5 | Sort bytter af. Færre brikker gør forsvaret lettere.
Rxe5 | Tårnet slår igen.
O-O | Kongen er i sikkerhed, og materialet er lige.
d4 | Hvid tager lidt plads.
Bf6 | Løberen kommer ud på en god diagonal og jager tårnet.
Re1 | Stillingen er næsten symmetrisk. Sort har klaret åbningen uden problemer.`)] },

{ id: 'dronninggambit', navn: 'Dronninggambit', hvid: true, kort: 'Byd en bonde for at få magten i midten.',
  hvorfor: 'En gambit betyder, at man ofrer noget. Her er det næsten gratis: tager sort bonden på c4, kan hvid som regel vinde den tilbage og har imens fået midten. Derfor er åbningen både sikker og aktiv.',
  plan: ['Pres d5 med bonden på c4, springeren på c3 og løberen på g5.', 'Få tårnet til c1, for c-linjen åbner sig.', 'Spil e4, når du kan, og tag hele midten.'],
  pas: 'Tager sort på c4, så skynd dig ikke at jage bonden. Spil e3, og tag den med løberen.',
  linjer: [
linje('Sådan spiller du den', 'Sort siger nej til bonden, og hvid lægger pres på d5.', `
d4 | Hvid tager midten.
d5 | Sort holder igen.
c4 | Gambitten. Bonden fra siden angriber d5. Forsvinder den bonde, ejer hvid midten.
e6 | Sort siger nej tak og støtter d5. Prisen er, at løberen på c8 bliver lukket inde.
Nc3 | Endnu en angriber på d5.
Nf6 | Endnu en forsvarer.
Bg5 | Løberen binder springeren: flytter den, er dronningen i fare. Så dækker den d5 dårligere.
Be7 | Sort ophæver bindingen ved at stille sig imellem.
e3 | Dækker c4 og åbner for den anden løber.
O-O | Sort rokerer.
Nf3 | Rolig udvikling.
Nbd7 | Støtter springeren på f6 og gør klar til at spille c5 senere.
Rc1 | Tårnet stiller sig på c-linjen, **før** den åbner.
c6 | Sort holder c-linjen lukket lidt endnu.
Bd3 | Hvid udvikler løberen.
dxc4 | Sort har ventet til nu, så løberen må flytte to gange.
Bxc4 | Bonden er hentet igen. Hvid har mere plads, og e4 er på vej.`),
linje('Sådan forsvarer sort sig', 'Slavisk forsvar: sort støtter d5 uden at lukke sin egen løber inde.', `
d4 | Hvid begynder.
d5 | Sort holder midten.
c4 | Gambitten bydes.
c6 | Slavisk. Bonden støtter d5 ligesom e6 ville, men diagonalen for løberen på c8 er fri.
Nf3 | Hvid udvikler.
Nf6 | Sort udvikler.
Nc3 | Mere pres på d5.
dxc4 | Nu tager sort bonden, for den kan dækkes med b5.
a4 | Hvid forhindrer b5, men svækker feltet b4.
Bf5 | Løberen kommer ud i det fri. Det er hele idéen med slavisk.
e3 | Hvid åbner for løberen, der skal hente bonden.
e6 | Først nu, hvor løberen er ude.
Bxc4 | Hvid får bonden igen.
Bb4 | Sort bruger det felt, a4 svækkede, og holder øje med e4.
O-O | Hvid rokerer.
O-O | Sort har alle sine gode brikker i spil og ingen svagheder. Forsvaret er lykkedes.`)] },

{ id: 'hollandsk', navn: 'Hollandsk forsvar', hvid: false, kort: 'Kæmp om e4 med f-bonden, og byg en stenmur. Mod d4.',
  hvorfor: 'De fleste svar på d4 er rolige. Med hollandsk siger sort fra første træk, at der skal spilles på kongefløjen. Opstillingen her hedder **stonewall**, stenmuren, og er let at huske, fordi bønderne altid står de samme steder.',
  plan: ['Byg muren: bønder på f5, e6, d5 og c6.', 'Få en springer til e4, hvor ingen bonde let kan jage den.', 'Før den dårlige løber over d7 og e8 til h5.'],
  pas: 'Bonden på f5 åbner mod din egen konge. Rokér tidligt, og hold øje med diagonalen fra h5 til e8.',
  linjer: [
linje('Sådan spiller du den', 'Sort bygger stenmuren og tager kontrol over e4.', `
d4 | Hvid tager midten.
f5 | Hollandsk. Bonden holder øje med e4, ligesom d5 ville, men fra den anden side.
g3 | Det bedste svar. Løberen på g2 skal presse midten og passe på kongen.
Nf6 | Endnu en vagt ved e4.
Bg2 | Løberen kigger ned ad den lange diagonal.
e6 | Første sten i muren. Den gør også plads til løberen.
Nf3 | Hvid udvikler.
d5 | Muren lukker diagonalen for løberen på g2.
O-O | Hvid rokerer.
Bd6 | Løberens bedste felt: den peger mod hvids konge.
c4 | Hvid angriber muren fra siden.
c6 | Den sidste sten. Slår hvid på d5, slår sort igen med en bonde, og muren står.
b3 | Hvid vil bytte sorts gode løber med sin egen på a3.
Qe7 | Forhindrer det. Dronningen dækker a3.
Bb2 | Så går løberen til b2 i stedet.
O-O | Kongen i sikkerhed, og tårnet støtter f-bonden.
Nbd2 | Hvid holder øje med e4.
Bd7 | Den dårlige løber begynder sin omvej.
Ne5 | Hvid sætter en springer i hullet på e5. Det er murens svage punkt.
Be8 | Videre til h5, hvor løberen endelig bliver stærk. Springeren på f6 er klar til e4.`),
linje('Sådan møder hvid den', 'Hvid rammer den svage diagonal med det samme og byder på en fælde.', `
d4 | Hvid begynder.
f5 | Hollandsk. Diagonalen fra h5 til sorts konge er nu åben.
Bg5 | Et generende træk. Spiller sort springeren til f6, kan hvid bytte den og ødelægge bønderne.
h6 | Sort vil jage løberen. Det er naturligt, men risikabelt.
Bh4 | Løberen bliver på linjen.
g5 | Sort tror, løberen er fanget.
e3 | Fælden. Slår sort løberen på h4, er dronningen til h5 skakmat, for intet kan stille sig imellem.
Nf6 | Sort opdager det og dækker h5.
Bg3 | Løberen er i sikkerhed, og sorts konge mangler sine bønder.
d6 | Sort lukker løberens diagonal.
h4 | Hvid bryder straks op på kongefløjen.
g4 | Sort holder linjen lukket, men efterlader huller på f4 og g6.
Ne2 | Springeren er på vej til f4.
Bg7 | Sort udvikler sig.
Nf4 | Et perfekt felt. Herfra kigger springeren på g6 og e6, og sort har intet trygt sted til kongen.`)] },

{ id: 'siciliansk', navn: 'Siciliansk forsvar', hvid: false, kort: 'Skarpt og populært. Spil på sejr fra start. Mod e4.',
  hvorfor: 'Sort svarer ikke med e5, men angriber d4 fra siden. Bytter man på d4, giver sort en sidebonde for en midterbonde og får en åben c-linje. Stillingen bliver skæv, så begge kan vinde. Varianten her hedder **dragen**.',
  plan: ['Byt c-bonden for hvids d-bonde.', 'Løberen på g7 er dragens ild: den rammer helt ned til b2.', 'Brug c-linjen til angreb, og bryd med d5, når det kan lade sig gøre.'],
  pas: 'Hvid angriber tit med h-bonden mod din konge. Gå til modangreb på dronningefløjen i stedet for kun at forsvare dig.',
  linjer: [
linje('Sådan spiller du den', 'Dragen: en stærk løber på g7 og modspil på c-linjen.', `
e4 | Hvid tager midten.
c5 | Siciliansk. Sort forhindrer, at hvid får både e4 og d4 gratis.
Nf3 | Gør klar til d4.
d6 | Holder en springer væk fra e5 og åbner for løberen.
d4 | Hvid åbner stillingen.
cxd4 | Sort bytter en sidebonde for en midterbonde. En god handel på lang sigt.
Nxd4 | Springeren står stærkt i midten.
Nf6 | Angriber e4, så hvid må dække den.
Nc3 | Dækker e4.
g6 | Dragen. Løberen skal til g7.
Be3 | Hvid støtter springeren på d4.
Bg7 | Dragens løber er på plads. Spil ikke springeren til g4 her, for så giver hvid skak på b5.
f3 | Dækker e4 og holder g4 lukket.
O-O | Kongen i sikkerhed bag løberen.
Qd2 | Hvid vil rokere langt og bytte dragens løber.
Nc6 | Presser d4.
O-O-O | Kongerne står på hver sin side. Nu er det et kapløb.
d5 | Sort bryder i midten, før angrebet på kongen kommer i gang. Et godt svar på et angreb i siden er et slag i midten.`),
linje('Sådan møder hvid den', 'Alapin med c3: hvid undgår al teorien og bygger en rigtig midte.', `
e4 | Hvid begynder.
c5 | Siciliansk.
c3 | Alapin. Hvid vil spille d4 og slå igen med en bonde, så midten bliver fuld.
d5 | Sort slår til med det samme. Dronningen kan ikke jages af en springer på c3, for dér står en bonde.
exd5 | Hvid slår.
Qxd5 | Sorts dronning står trygt i midten for en gangs skyld.
d4 | Hvid får sin midterbonde.
Nf6 | Sort udvikler.
Nf3 | Hvid udvikler.
e6 | Gør klar til at få løberen ud.
Bd3 | Løberen sigter mod den fløj, hvor sort vil rokere.
Nc6 | Pres på d4.
O-O | Hvid er hurtigst i sikkerhed.
cxd4 | Sort bytter.
cxd4 | Hvid får en fri bonde på d4 uden naboer. Den giver plads, men skal passes på.
Be7 | Sort gør klar til rokade.
Nc3 | Nu kan springeren endelig jage dronningen, og hvid vinder tid.
Qd6 | Dronningen går væk. Hvid har plads og let spil, og sort har et mål på d4.`)] },

{ id: 'fransk', navn: 'Fransk forsvar', hvid: false, kort: 'Solidt som en mur, og så angreb på hvids bønder. Mod e4.',
  hvorfor: 'Sort lader hvid bygge en stor midte og piller den så fra hinanden. Kæden af bønder hos hvid har en rod på d4, og det er den, sort angriber igen og igen.',
  plan: ['Spil d5 og derefter c5 mod hvids midte.', 'Saml angribere på d4: springer på c6, dronning på b6, springer på f5.', 'Senere kan f6 angribe spidsen på e5.'],
  pas: 'Løberen på c8 er lukket inde bag e6. Husk den, og find et sted til den, for eksempel på d7.',
  linjer: [
linje('Sådan spiller du den', 'Fremstødsvarianten, hvor sort lægger pres på d4.', `
e4 | Hvid tager midten.
e6 | Fransk. Beskedent, men det forbereder d5.
d4 | Hvid tager hele midten.
d5 | Nu udfordrer sort den.
e5 | Hvid går forbi og tager plads. Springeren kan ikke komme til f6.
c5 | Sort angriber kæden af bønder ved roden, d4.
c3 | Hvid støtter roden.
Nc6 | Angriber nummer to på d4.
Nf3 | Forsvarer nummer to.
Qb6 | Dronningen presser både d4 og b2.
a3 | Hvid vil lukke dronningefløjen med b4.
Nh6 | Springeren tager omvejen til f5, fordi f6 er optaget.
b4 | Hvid vinder plads.
cxd4 | Sort åbner spillet, før c-bonden bliver jaget.
cxd4 | Hvid slår igen.
Nf5 | Tre brikker ser nu på d4. Hvid er bundet til at passe på den.
Bb2 | Løberen må stå passivt og dække d4. Det er præcis, hvad sort ville opnå.`),
linje('Sådan møder hvid den', 'Tarrasch med springeren til d2: fleksibelt og uden bindinger.', `
e4 | Hvid begynder.
e6 | Fransk.
d4 | Fuld midte.
d5 | Sort udfordrer.
Nd2 | Dækker e4. På c3 kunne løberen binde springeren fra b4, men det kan den ikke her.
Nf6 | Sort lægger mere pres på e4.
e5 | Hvid går frem og vinder tid, for springeren skal flytte.
Nfd7 | Springeren støtter c5 i stedet.
Bd3 | Løberen peger mod sorts kongefløj.
c5 | Sort angriber roden, som altid i fransk.
c3 | Hvid holder på d4.
Nc6 | Mere pres.
Ne2 | En klog placering. Springeren dækker d4 og gør f3 ledig til den anden springer.
cxd4 | Sort bytter.
cxd4 | Midten holder.
f6 | Sort angriber nu også spidsen på e5.
exf6 | Hvid slår og åbner e-linjen mod den svage bonde på e6.
Nxf6 | Sorts brikker bliver friere.
O-O | Hvid er i sikkerhed. Nu er målet klart: pres mod e6, for eksempel med en springer på f3 og en løber på f4.`)] },

{ id: 'carokann', navn: 'Caro-Kann', hvid: false, kort: 'Trygt og logisk, med løberen ude i det fri. Mod e4.',
  hvorfor: 'Caro-Kann har samme idé som fransk: støt d5 og udfordr midten. Men c6 lukker ikke løberen på c8 inde. Sort får en sund stilling uden svagheder og taber sjældent hurtigt.',
  plan: ['Spil d5, støttet af c6.', 'Få løberen ud på f5, **før** du spiller e6.', 'Byt løberen af, og hav en solid stilling til slutspillet.'],
  pas: 'Når hvid spiller h4, truer h5 med at fange løberen på g6. Giv den et hul med h6.',
  linjer: [
linje('Sådan spiller du den', 'Den klassiske hovedvej med løberen til f5.', `
e4 | Hvid begynder.
c6 | Caro-Kann. Forbereder d5 uden at stå i vejen for løberen.
d4 | Hvid tager midten.
d5 | Sort udfordrer e4.
Nc3 | Hvid dækker bonden.
dxe4 | Sort bytter den af, så hvid kun har én bonde i midten.
Nxe4 | Springeren slår igen.
Bf5 | Løberen kommer ud med en trussel mod springeren. Det er hele pointen med c6.
Ng3 | Springeren flytter og jager løberen.
Bg6 | Løberen bliver på sin diagonal.
h4 | Hvid truer med h5 og at fange løberen.
h6 | Et hul på h7. Uden det var løberen tabt.
Nf3 | Hvid udvikler.
Nd7 | Forhindrer springeren i at komme til e5.
h5 | Hvid tager plads.
Bh7 | Hullet bliver brugt.
Bd3 | Hvid vil bytte sorts stærke løber.
Bxd3 | Det er fint for sort. Færre brikker betyder et mindre angreb.
Qxd3 | Hvid slår igen.
e6 | Først nu, hvor løberen er ude og byttet. Sort har ingen svagheder.`),
linje('Sådan møder hvid den', 'Fremstød: hvid går forbi, tager plads og udvikler roligt.', `
e4 | Hvid begynder.
c6 | Caro-Kann.
d4 | Fuld midte.
d5 | Sort udfordrer.
e5 | Hvid går forbi. Nu mangler sort plads, og f6 er optaget.
Bf5 | Løberen skal stadig ud først.
Nf3 | Rolig udvikling i stedet for at jage løberen.
e6 | Sort bygger sin mur bag løberen.
Be2 | Beskedent, men klogt. Hvid vil hurtigt rokere.
Nd7 | Sort udvikler.
O-O | Kongen i sikkerhed.
Ne7 | Springeren må tage den bagvej, der er.
Nbd2 | På vej til b3.
h6 | Sort giver løberen et hul.
Nb3 | Springeren forhindrer bonden i at komme til c5, og det er sorts vigtigste befrielse. Hvid har plads og tid.`)] },

{ id: 'skandinavisk', navn: 'Skandinavisk forsvar', hvid: false, kort: 'Den letteste at lære. Spil d5 i første træk. Mod e4.',
  hvorfor: 'Sort udfordrer e4 med det samme, så du møder næsten altid den samme stilling. Dronningen kommer tidligt ud, hvilket normalt er en dårlig idé, men her har den et trygt felt på a5.',
  plan: ['Slå igen med dronningen, og sæt den på a5.', 'Spil c6, så dronningen kan komme hjem.', 'Løberen til f5, derefter e6.'],
  pas: 'Hvid vinder tid på din dronning. Spild ikke flere træk med den, og hold vejen hjem åben.',
  linjer: [
linje('Sådan spiller du den', 'Dronningen til a5 og en solid mur af bønder på c6 og e6.', `
e4 | Hvid begynder.
d5 | Skandinavisk. Sort angriber e4 uden at vente.
exd5 | Hvid slår. Næsten alle gør det.
Qxd5 | Dronningen slår igen og er ude alt for tidligt efter bogen.
Nc3 | Hvid udvikler med en trussel mod dronningen.
Qa5 | Her er den svær at jage, og den binder senere springeren på c3.
d4 | Hvid tager midten.
Nf6 | Sort udvikler.
Nf3 | Hvid udvikler.
c6 | En vejbane hjem til dronningen via c7 og d8. Bonden dækker også d5.
Bc4 | Løberen sigter mod f7.
Bf5 | Løberen ud, før e6 lukker. Du kender idéen fra Caro-Kann.
Bd2 | Hvid gør klar til at flytte springeren og ramme dronningen.
e6 | Lukker diagonalen mod f7 og åbner for den anden løber.
Qe2 | Hvid gør klar til lang rokade.
Bb4 | Løberen presser springeren på c3 og hjælper dronningen.
O-O-O | Hvid rokerer langt.
Nbd7 | Sort har alt ude og kan selv vælge, hvor kongen skal hen.`),
linje('Sådan møder hvid den', 'Hvid bruger den tid, dronningen koster, og jager også løberen.', `
e4 | Hvid begynder.
d5 | Skandinavisk.
exd5 | Hvid slår.
Qxd5 | Dronningen er ude.
Nc3 | Gratis udvikling, fordi dronningen må flytte.
Qa5 | Det sædvanlige felt.
d4 | Midten er hvids.
Nf6 | Sort udvikler.
Nf3 | Hvid udvikler.
c6 | Dronningens vej hjem.
Bc4 | Mod f7.
Bf5 | Løberen er ude.
Ne5 | Springer og løber rammer f7 sammen, så sort må reagere.
e6 | Dækker f7, men nu kan løberen på f5 ikke komme hjem.
g4 | Derfor jager hvid den.
Bg6 | Det eneste gode felt.
h4 | Nu truer h5 med at fange løberen. Hvid har fart på, og sort skal spille præcist.`)] },

{ id: 'kongeindisk', navn: 'Kongeindisk forsvar', hvid: false, kort: 'Lad hvid få midten, og storm så kongen. Mod d4.',
  hvorfor: 'Sort lader hvid bygge en kæmpe midte og gemmer kongen bag en løber på g7. Så låser sort midten og angriber kongen. Opstillingen kan bruges mod næsten alt undtagen e4.',
  plan: ['Springer f6, bonde g6, løber g7, bonde d6 og rokade.', 'Angrib midten med e5.', 'Når midten er låst, går f-bonden frem mod hvids konge.'],
  pas: 'Hvid angriber på den anden side og er tit hurtigst. Tøv ikke med f5, når midten er låst.',
  linjer: [
linje('Sådan spiller du den', 'Den klassiske variant, hvor begge angriber på hver sin side.', `
d4 | Hvid tager midten.
Nf6 | Sort venter med bønderne, men forhindrer e4 lige nu.
c4 | Hvid tager mere plads.
g6 | Løberen skal til g7.
Nc3 | Nu truer e4.
Bg7 | Løberen sigter mod midten på lang afstand.
e4 | Hvid får sin store midte. Det er med vilje fra sorts side.
d6 | Stopper e5 og gør klar til modangrebet.
Nf3 | Hvid udvikler.
O-O | Kongen er i sikkerhed efter fem træk.
Be2 | Hvid gør klar til rokade.
e5 | Modangrebet. Slår hvid på e5 og henter bonden med springeren, tager sort på e4 og får den igen.
O-O | Hvid dropper bonden og rokerer.
Nc6 | Presser d4, så hvid må vælge.
d5 | Hvid låser midten og jager springeren.
Ne7 | Springeren går mod kongefløjen, hvor angrebet skal være.
Ne1 | Hvid gør klar til at støtte c5 fra d3.
Nd7 | Flytter væk fra f-bonden, og det er hele idéen.
Nd3 | Hvid er på vej frem på dronningefløjen.
f5 | Stormen begynder. Når midten er låst, angriber man i den retning, ens bønder peger.`),
linje('Sådan møder hvid den', 'Hvid sætter selv en løber på g2, så kongen står trygt mod stormen.', `
d4 | Hvid begynder.
Nf6 | Sort venter.
c4 | Plads.
g6 | Kongeindisk på vej.
Nf3 | Hvid venter med e4.
Bg7 | Løberen på plads.
g3 | Fianchetto. Løberen på g2 bliver kongens bedste vagt.
O-O | Sort rokerer.
Bg2 | Nu er et angreb på kongefløjen meget sværere for sort.
d6 | Forbereder e5.
O-O | Hvid rokerer bag løberen.
Nbd7 | Støtter e5.
Nc3 | Hvid udvikler.
e5 | Sorts sædvanlige modstød.
e4 | Hvid tager plads og lader spændingen stå.
c6 | Sort dækker d5 og giver dronningen en vej ud.
h3 | Holder brikker væk fra g4. Hvid har mere plads og en tryg konge, så sorts storm kommer ikke af sted.`)] },
];
