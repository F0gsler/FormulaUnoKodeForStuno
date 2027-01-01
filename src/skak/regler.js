// Skakreglerne. Felter har nummer 0-63 fra a8 til h1. Hver brik har et fast nummer, så den kan glide fra felt til felt.
// En stilling: b (brættet), hvid (er det hvids tur?), ret (rokaderet, fx "KQkq"), forbi (felt til en passant eller -1),
// ro (halvtræk siden sidste bondetræk eller slag) og sidste ([fra, til]).
// Et træk: { fra, til } og evt. slag (feltet, hvor den slåede brik står), bliv (Q, R, B, N) eller taarn ([fra, til] ved rokade).
export const felt = s => 'abcdefgh'.indexOf(s[0]) + (8 - s[1]) * 8;
const feltnavn = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));

// Alle felter, en brik kan nå fra hvert felt, regnet ud én gang.
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LIGE = [[1, 0], [-1, 0], [0, 1], [0, -1]], HEST = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const straaler = (retninger, langt) => Array.from({ length: 64 }, (_, i) => retninger.map(([dx, dy]) => {
  const r = []; let x = i % 8 + dx, y = (i >> 3) + dy;
  while (x >= 0 && x < 8 && y >= 0 && y < 8) { r.push(x + y * 8); if (!langt) break; x += dx; y += dy; }
  return r;
}).filter(r => r.length));
const VEJ = { N: straaler(HEST), K: straaler([...DIAG, ...LIGE]), B: straaler(DIAG, 1), R: straaler(LIGE, 1), Q: straaler([...DIAG, ...LIGE], 1) };
const BONDE = [1, -1].map(op => straaler([[1, op], [-1, op]]).map(r => r.flat())); // [0]: sort slår nedad, [1]: hvid slår opad

export function startstilling() {
  let nr = 0; const r = 'RNBQKBNR', b = Array(64).fill(null), ny = (type, hvid) => ({ nr: nr++, type, hvid });
  for (let i = 0; i < 8; i++) { b[i] = ny(r[i], false); b[8 + i] = ny('P', false); b[48 + i] = ny('P', true); b[56 + i] = ny(r[i], true); }
  return { b, hvid: true, ret: 'KQkq', forbi: -1, ro: 0, sidste: null };
}
export function truet(b, i, afHvid) {
  for (const j of BONDE[afHvid ? 0 : 1][i]) { const p = b[j]; if (p && p.type === 'P' && p.hvid === afHvid) return true; }
  for (const [j] of VEJ.N[i]) { const p = b[j]; if (p && p.type === 'N' && p.hvid === afHvid) return true; }
  for (const [t, veje] of [['B', VEJ.B[i]], ['R', VEJ.R[i]]]) for (const r of veje) for (let k = 0; k < r.length; k++) {
    const p = b[r[k]]; if (!p) continue;
    if (p.hvid === afHvid && (p.type === t || p.type === 'Q' || (!k && p.type === 'K'))) return true;
    break;
  }
  return false;
}
const konge = (b, hvid) => b.findIndex(p => p && p.type === 'K' && p.hvid === hvid);
export const skak = (s, hvid = s.hvid) => truet(s.b, konge(s.b, hvid), !hvid);

// Træk efter brikkernes gang. Om egen konge bliver stående i skak, tjekkes bagefter.
function mulige(s, kunSlag) {
  const ud = [], { b, hvid } = s;
  for (let fra = 0; fra < 64; fra++) {
    const p = b[fra]; if (!p || p.hvid !== hvid) continue;
    if (p.type === 'P') {
      const op = hvid ? -8 : 8, til = fra + op, sidst = til < 8 || til > 55, laeg = t => { if (sidst) for (const bliv of 'QRBN') ud.push({ ...t, bliv }); else ud.push(t); };
      if (!b[til] && (!kunSlag || sidst)) { laeg({ fra, til }); if (!sidst && fra >> 3 === (hvid ? 6 : 1) && !b[til + op]) ud.push({ fra, til: til + op }); }
      for (const j of BONDE[hvid ? 1 : 0][fra]) if (b[j] ? b[j].hvid !== hvid : j === s.forbi) laeg({ fra, til: j, slag: b[j] ? j : j - op });
      continue;
    }
    for (const r of VEJ[p.type][fra]) for (const til of r) { const m = b[til]; if (!m) { if (!kunSlag) ud.push({ fra, til }); continue; } if (m.hvid !== hvid) ud.push({ fra, til, slag: til }); break; }
    if (p.type === 'K' && !kunSlag && !truet(b, fra, !hvid)) {
      if (s.ret.includes(hvid ? 'K' : 'k') && !b[fra + 1] && !b[fra + 2] && !truet(b, fra + 1, !hvid)) ud.push({ fra, til: fra + 2, taarn: [fra + 3, fra + 1] });
      if (s.ret.includes(hvid ? 'Q' : 'q') && !b[fra - 1] && !b[fra - 2] && !b[fra - 3] && !truet(b, fra - 1, !hvid)) ud.push({ fra, til: fra - 2, taarn: [fra - 4, fra - 1] });
    }
  }
  return ud;
}
const HJOERNE = { 0: 'q', 4: 'kq', 7: 'k', 56: 'Q', 60: 'KQ', 63: 'K' };
// Giver en ny stilling. Brættet kopieres, så den gamle er urørt.
export function udfoer(s, t) {
  const b = s.b.slice(), p = b[t.fra]; let ret = s.ret;
  if (t.slag != null) b[t.slag] = null;
  b[t.fra] = null; b[t.til] = t.bliv ? { nr: p.nr, type: t.bliv, hvid: p.hvid } : p;
  if (t.taarn) { b[t.taarn[1]] = b[t.taarn[0]]; b[t.taarn[0]] = null; }
  if (ret) for (const i of [t.fra, t.til]) if (HJOERNE[i]) for (const c of HJOERNE[i]) ret = ret.replace(c, '');
  return { b, hvid: !s.hvid, ret, forbi: p.type === 'P' && Math.abs(t.til - t.fra) === 16 ? (t.fra + t.til) / 2 : -1, ro: p.type === 'P' || t.slag != null ? 0 : s.ro + 1, sidste: [t.fra, t.til] };
}
// Alle lovlige træk som [træk, ny stilling].
export function videre(s, kunSlag = false) { const ud = []; for (const t of mulige(s, kunSlag)) { const n = udfoer(s, t); if (!skak(n, s.hvid)) ud.push([t, n]); } return ud; }
export const lovlige = s => videre(s).map(([t]) => t);
export const status = s => skak(s) ? lovlige(s).length ? 'skak' : 'mat' : '';

// Skriver et lovligt træk som i en skakbog: e4, Nbd2, exd5, O-O, e8=Q+ og Qh5#.
export function skriv(s, t) {
  const p = s.b[t.fra], n = udfoer(s, t); let ud;
  if (t.taarn) ud = t.til > t.fra ? 'O-O' : 'O-O-O';
  else if (p.type === 'P') ud = (t.slag != null ? feltnavn(t.fra)[0] + 'x' : '') + feltnavn(t.til) + (t.bliv ? '=' + t.bliv : '');
  else {
    const andre = lovlige(s).filter(x => x.til === t.til && x.fra !== t.fra && s.b[x.fra].type === p.type), [l, r] = feltnavn(t.fra);
    ud = p.type + (!andre.length ? '' : andre.every(x => feltnavn(x.fra)[0] !== l) ? l : andre.every(x => feltnavn(x.fra)[1] !== r) ? r : l + r) + (t.slag != null ? 'x' : '') + feltnavn(t.til);
  }
  return ud + (skak(n) ? lovlige(n).length ? '+' : '#' : '');
}
// Spiller et træk, der er skrevet som i en skakbog. Kaster en fejl, hvis det ikke er lovligt.
export function spil(s, tekst) {
  const t = lovlige(s).find(x => skriv(s, x) === tekst); if (!t) throw new Error(`${tekst}: ulovligt træk eller skrevet forkert`);
  return udfoer(s, t);
}

// Samme nøgle betyder samme stilling. Bruges til at finde gentagelser.
export const noegle = s => s.b.map(p => p ? p.hvid ? p.type : p.type.toLowerCase() : '.').join('') + s.hvid + s.ret + (s.forbi >= 0 && mulige(s, true).some(t => t.til === s.forbi && s.b[t.fra].type === 'P') ? s.forbi : '');
// Er spillet slut? Får alle stillinger i spillet og giver null, 'mat', 'pat', 'gentagelse', 'halvtreds' eller 'brikker'.
export function slut(stillinger) {
  const s = stillinger.at(-1);
  if (!lovlige(s).length) return skak(s) ? 'mat' : 'pat';
  const rest = s.b.flatMap((p, i) => p && p.type !== 'K' ? [[p.type, (i + (i >> 3)) % 2]] : []);
  if (rest.length < 2 ? rest.every(([t]) => 'BN'.includes(t)) : rest.every(([t, f]) => t === 'B' && f === rest[0][1])) return 'brikker';
  if (s.ro >= 100) return 'halvtreds';
  const n = noegle(s); return stillinger.filter(x => noegle(x) === n).length >= 3 ? 'gentagelse' : null;
}
