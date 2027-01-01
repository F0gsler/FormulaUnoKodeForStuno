// Computerens tanker: den prøver træk og modtræk et antal træk frem og tæller brikker og gode felter.
import { noegle, skak, videre } from './regler.js';
import { AABNINGER } from './aabninger.js';

const VAERDI = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 }, MAT = 100000;
// Hvor gode felterne er for hver brik, set fra hvids side med a8 øverst til venstre.
const FELT = {
  P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
};
const midte = i => 14 - 4 * (Math.abs(i % 8 - 3.5) + Math.abs((i >> 3) - 3.5));
// Stillingen set fra den, der er i trækket. 100 er en bonde.
export function vurder(s) {
  let p = 0, officerer = 0; const k = [0, 0];
  for (let i = 0; i < 64; i++) {
    const q = s.b[i]; if (!q) continue; const j = q.hvid ? i : i ^ 56, f = q.hvid ? 1 : -1;
    if (q.type === 'K') { k[q.hvid ? 0 : 1] = i; continue; }
    if (q.type !== 'P') officerer += VAERDI[q.type]; p += f * (VAERDI[q.type] + FELT[q.type][j]);
  }
  if (officerer > 2600) p += FELT.K[k[0]] - FELT.K[k[1] ^ 56];
  else { // Slutspil: kongerne skal frem, og den stærke part skal presse den andens konge mod kanten og gå tættere på.
    p += midte(k[0]) - midte(k[1]); const f = Math.sign(p), svag = p > 0 ? k[1] : k[0];
    if (Math.abs(p) > 250) p -= f * (3 * midte(svag) + 4 * (Math.abs(k[0] % 8 - k[1] % 8) + Math.abs((k[0] >> 3) - (k[1] >> 3))));
  }
  return s.hvid ? p : -p;
}
const orden = s => ([t]) => (t.slag != null ? 10 * VAERDI[s.b[t.slag].type] - VAERDI[s.b[t.fra].type] + 10000 : 0) + (t.bliv ? VAERDI[t.bliv] + 9000 : 0) + FELT[s.b[t.fra].type][s.hvid ? t.til : t.til ^ 56];
const sorter = (s, v, foerst) => { const o = orden(s); return v.map(x => [x, foerst && x[0].fra === foerst.fra && x[0].til === foerst.til ? 1e6 : o(x)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); };

class ForSent extends Error {}
// Finder et træk. set: nøgler på stillinger, der allerede har været på brættet. Giver { traek, point, dybde }.
export function findTraek(s, { dybde, tid = Infinity, stoej = 0, set = [] }) {
  const stop = Date.now() + tid, hist = new Set(set); let n = 0;
  const ro = (s, a, b) => { // Regn slag færdige, så computeren ikke stopper midt i et bytte.
    const nu = vurder(s); if (nu >= b) return nu; if (nu > a) a = nu;
    for (const [, x] of sorter(s, videre(s, true))) { const p = -ro(x, -b, -a); if (p >= b) return p; if (p > a) a = p; }
    return a;
  };
  const soeg = (s, d, a, b, dyb) => {
    if (!(++n & 1023) && Date.now() > stop) throw new ForSent();
    if (s.ro >= 100) return 0;
    const iSkak = skak(s); if (iSkak && dyb < 12) d++;
    if (d <= 0) return ro(s, a, b);
    const v = videre(s); if (!v.length) return iSkak ? dyb - MAT : 0;
    for (const [, x] of sorter(s, v)) { const p = -soeg(x, d - 1, -b, -a, dyb + 1); if (p >= b) return p; if (p > a) a = p; }
    return a;
  };
  let rod = sorter(s, videre(s)), bedst = null;
  const start = new Map(rod.map(([t, x]) => [t, (hist.has(noegle(x)) ? 1 : 0)]));
  for (let d = 1; d <= dybde; d++) {
    let a = -Infinity, valg = null;
    try {
      for (const [t, x] of rod) {
        // Med støj skal alle træk have et præcist tal, ellers kan grænsen bruges til at springe over.
        let p = start.get(t) ? 0 : -soeg(x, d - 1, -Infinity, stoej ? Infinity : -a, 1);
        if (stoej && d === dybde && Math.abs(p) < MAT / 2) p += (Math.random() - .5) * 2 * stoej;
        if (p > a) { a = p; valg = t; }
      }
    } catch (e) { if (!(e instanceof ForSent)) throw e; if (valg && bedst) { bedst = { traek: valg, point: a, dybde: d - 1 }; } break; }
    bedst = { traek: valg, point: a, dybde: d }; rod = sorter(s, rod, valg);
    if (Math.abs(a) > MAT / 2) break;
  }
  return bedst;
}

// Følger spillet en af åbningerne, spiller computeren videre efter den.
const BOG = AABNINGER.map(a => a.linjer[0].traek.map(t => t[0]));
export function bogtraek(s, spillet) {
  const naeste = BOG.filter(l => l.length > spillet.length && spillet.every((t, i) => l[i] === t)).map(l => l[spillet.length]);
  return naeste.length ? naeste[Math.floor(Math.random() * naeste.length)] : null;
}
export const NIVEAUER = {
  let: { navn: 'Let', om: 'Ser kun ét træk frem og laver fejl.', dybde: 1, stoej: 140 },
  mellem: { navn: 'Mellem', om: 'Ser to træk frem og straffer de fleste fejl.', dybde: 2, stoej: 25 },
  svaer: { navn: 'Svær', om: 'Tænker i et sekund og ser så langt frem, den kan nå.', dybde: 20, tid: 1000 },
};
