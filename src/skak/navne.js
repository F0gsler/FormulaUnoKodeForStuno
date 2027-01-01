// Navne på skakåbninger, så spillet kan fortælle, hvad man er på vej ind i. En linje er: navn | træk | evt. id på siden med åbningen.
// Stillingen tæller, ikke rækkefølgen: kommer man til den samme stilling ad en anden vej, er navnet det samme.
import { noegle, spil, startstilling } from './regler.js';

export const LINJER = `
Kongebondeåbning | e4
Dronningebondeåbning | d4
Engelsk åbning | c4
Réti-åbning | Nf3
Birds åbning | f4
Larsens åbning | b3
Grobs angreb | g4
Kongens fianchetto | g3
Van 't Kruijs' åbning | e3
Siciliansk forsvar | e4 c5 | siciliansk
Siciliansk: åben variant | e4 c5 Nf3 d6 d4 cxd4 Nxd4 | siciliansk
Siciliansk: Najdorf | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 | siciliansk
Siciliansk: dragen | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 | siciliansk
Siciliansk: Scheveningen | e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 | siciliansk
Siciliansk: Sveshnikov | e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 | siciliansk
Siciliansk: Taimanov | e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 | siciliansk
Siciliansk: Alapin | e4 c5 c3 | siciliansk
Siciliansk: lukket | e4 c5 Nc3 | siciliansk
Siciliansk: Rossolimo | e4 c5 Nf3 Nc6 Bb5 | siciliansk
Siciliansk: Smith-Morra-gambit | e4 c5 d4 cxd4 c3 | siciliansk
Fransk forsvar | e4 e6 | fransk
Fransk: fremstødsvarianten | e4 e6 d4 d5 e5 | fransk
Fransk: Tarrasch | e4 e6 d4 d5 Nd2 | fransk
Fransk: Winawer | e4 e6 d4 d5 Nc3 Bb4 | fransk
Fransk: klassisk | e4 e6 d4 d5 Nc3 Nf6 | fransk
Fransk: afbytning | e4 e6 d4 d5 exd5 exd5 | fransk
Caro-Kann | e4 c6 | carokann
Caro-Kann: fremstødsvarianten | e4 c6 d4 d5 e5 | carokann
Caro-Kann: klassisk | e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 | carokann
Caro-Kann: afbytning | e4 c6 d4 d5 exd5 cxd5 | carokann
Skandinavisk forsvar | e4 d5 | skandinavisk
Skandinavisk: hovedvarianten | e4 d5 exd5 Qxd5 Nc3 Qa5 | skandinavisk
Skandinavisk: moderne | e4 d5 exd5 Nf6 | skandinavisk
Aljechins forsvar | e4 Nf6
Pirc-forsvar | e4 d6 d4 Nf6 Nc3 g6
Moderne forsvar | e4 g6
Nimzowitsch-forsvar | e4 Nc6
Åbent spil | e4 e5
Kongespringerspil | e4 e5 Nf3
Kongegambit | e4 e5 f4
Kongegambit: modtaget | e4 e5 f4 exf4
Wienerparti | e4 e5 Nc3
Løberspil | e4 e5 Bc4
Skolematforsøget | e4 e5 Qh5
Midterspil | e4 e5 d4 exd4 Qxd4
Dansk gambit | e4 e5 d4 exd4 c3
Philidors forsvar | e4 e5 Nf3 d6
Russisk forsvar (Petrov) | e4 e5 Nf3 Nf6
Damiano-forsvar | e4 e5 Nf3 f6
Italiensk åbning | e4 e5 Nf3 Nc6 Bc4 | italiensk
Italiensk: Giuoco Piano | e4 e5 Nf3 Nc6 Bc4 Bc5 | italiensk
Italiensk: Evans-gambit | e4 e5 Nf3 Nc6 Bc4 Bc5 b4 | italiensk
Italiensk: tospringerspil | e4 e5 Nf3 Nc6 Bc4 Nf6 | italiensk
Italiensk: Fried Liver-angrebet | e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 | italiensk
Spansk åbning | e4 e5 Nf3 Nc6 Bb5 | spansk
Spansk: Morphy-forsvar | e4 e5 Nf3 Nc6 Bb5 a6 | spansk
Spansk: Berlinermuren | e4 e5 Nf3 Nc6 Bb5 Nf6 | spansk
Spansk: afbytning | e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 | spansk
Spansk: lukket | e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 | spansk
Skotsk åbning | e4 e5 Nf3 Nc6 d4
Skotsk gambit | e4 e5 Nf3 Nc6 d4 exd4 Bc4
Ponziani-åbning | e4 e5 Nf3 Nc6 c3
Trespringerspil | e4 e5 Nf3 Nc6 Nc3
Firespringerspil | e4 e5 Nf3 Nc6 Nc3 Nf6
Lukket spil | d4 d5
Dronninggambit | d4 d5 c4 | dronninggambit
Dronninggambit: modtaget | d4 d5 c4 dxc4 | dronninggambit
Dronninggambit: afslået | d4 d5 c4 e6 | dronninggambit
Dronninggambit: slavisk | d4 d5 c4 c6 | dronninggambit
Dronninggambit: halvslavisk | d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 | dronninggambit
Dronninggambit: Tarrasch | d4 d5 c4 e6 Nc3 c5 | dronninggambit
Albins modgambit | d4 d5 c4 e5
London-systemet | d4 d5 Bf4 | london
London-systemet | d4 Nf6 Bf4 | london
London-systemet | d4 d5 Nf3 Nf6 Bf4 | london
London-systemet | d4 Nf6 Nf3 e6 Bf4 | london
London-systemet | d4 Nf6 Nf3 g6 Bf4 | london
Colle-systemet | d4 d5 Nf3 Nf6 e3
Blackmar-Diemer-gambit | d4 d5 e4
Trompowsky-angreb | d4 Nf6 Bg5
Veresov-angreb | d4 d5 Nc3 Nf6 Bg5
Indisk forsvar | d4 Nf6
Kongeindisk forsvar | d4 Nf6 c4 g6 Nc3 Bg7 | kongeindisk
Kongeindisk: klassisk | d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 | kongeindisk
Kongeindisk: fianchetto | d4 Nf6 c4 g6 Nf3 Bg7 g3 | kongeindisk
Grünfeld-forsvar | d4 Nf6 c4 g6 Nc3 d5
Nimzo-indisk forsvar | d4 Nf6 c4 e6 Nc3 Bb4
Dronningeindisk forsvar | d4 Nf6 c4 e6 Nf3 b6
Katalansk åbning | d4 Nf6 c4 e6 g3
Moderne Benoni | d4 Nf6 c4 c5 d5 e6
Benkö-gambit | d4 Nf6 c4 c5 d5 b5
Budapest-gambit | d4 Nf6 c4 e5
Hollandsk forsvar | d4 f5 | hollandsk
Hollandsk: stonewall | d4 f5 g3 Nf6 Bg2 e6 Nf3 d5 | hollandsk
Hollandsk: Leningrad | d4 f5 g3 Nf6 Bg2 g6 | hollandsk
Hollandsk: Staunton-gambit | d4 f5 e4 | hollandsk
Engelsk: symmetrisk | c4 c5
Engelsk: omvendt siciliansk | c4 e5
Engelsk: anglo-indisk | c4 Nf6
Réti-åbning: hovedvarianten | Nf3 d5 c4
Kongeindisk angreb | Nf3 d5 g3
Froms gambit | f4 e5`;

// Stilling -> navnet her, og de navne, man kan nå herfra (de nærmeste først).
let bog = null;
function aabn() {
  bog = new Map(); const hent = s => { const n = noegle(s); if (!bog.has(n)) bog.set(n, { navn: null, id: null, frem: new Map() }); return bog.get(n); };
  for (const l of LINJER.trim().split('\n')) {
    const [navn, t, id] = l.split(' | '), traek = t.trim().split(' '); let s = startstilling();
    traek.forEach((x, i) => { const p = hent(s), f = traek.length - i; if (!(p.frem.get(navn) <= f)) p.frem.set(navn, f); s = spil(s, x); });
    Object.assign(hent(s), { navn: navn.trim(), id: id?.trim() || null });
  }
  return bog;
}
// Gæt på åbningen ud fra alle stillinger i spillet: { navn, id, maaske: [navne], ude }. ude: spillet har forladt de kendte veje.
export function gaetAabning(stillinger) {
  bog ??= aabn(); let navn = null, id = null, sidst = 0;
  stillinger.slice(0, 30).forEach((s, i) => { const p = bog.get(noegle(s)); if (!p) return; sidst = i; if (p.navn) ({ navn, id } = p); });
  const her = stillinger.length - 1 === sidst ? bog.get(noegle(stillinger.at(-1))) : null;
  return { navn, id, maaske: her ? [...her.frem].filter(([n]) => n !== navn).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([n]) => n) : [], ude: !her };
}
