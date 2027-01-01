// XP, niveau og dage i træk.
import { S } from './fremgang.js';
import { $ } from './ui.js';

const TITLER = ['Rookie', 'Kartkører', 'Testkører', 'Reservekører', 'Racerkører', 'Podiekører', 'Løbsvinder', 'Verdensmester'];
export const MAAL = 60; // XP om dagen

export const dagKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const xpDage = () => { const r = {}; for (const x of Object.values(S.l)) { r[dagKey(x.t)] = (r[dagKey(x.t)] || 0) + x.xp; for (const t of x.rep || []) r[dagKey(t)] = (r[dagKey(t)] || 0) + 5; } return r; };
export const dagFoer = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return dagKey(d); };
export function tal() {
  const d = xpDage(), xp = Object.values(d).reduce((a, b) => a + b, 0);
  let n = 1; while (50 * n * (n + 1) <= xp) n++;
  const fra = 50 * n * (n - 1), til = 50 * n * (n + 1);
  let s = 0, i = d[dagFoer(0)] ? 0 : 1; while (d[dagFoer(i)]) { s++; i++; }
  return { xp, niv: n, titel: TITLER[Math.min(n, TITLER.length) - 1], del: (xp - fra) / (til - fra), til: til - xp, stime: s, idag: d[dagFoer(0)] || 0, d };
}
export const stat = () => { const t = tal(); $('#stat').innerHTML = `<span>Niveau ${t.niv}</span><i><b style="width:${t.del * 100}%"></b></i><span>${t.stime} ${t.stime === 1 ? 'dag' : 'dage'} i træk</span>`; };
