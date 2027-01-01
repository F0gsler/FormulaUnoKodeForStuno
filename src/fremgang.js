// Elevens fremgang: i browseren, i fremgang.json via start.py og i skyen på claude.ai.
import { toast } from './ui.js';

// skak: det igangværende spil mod computeren {niv,hvid,traek}
// l: klarede lektioner {id:{t,xp,kode,rep:[]}}, kladde/hint/forsoeg/facit pr. lektion
export const S = { l: {}, kladde: {}, hint: {}, forsoeg: {}, facit: {}, sti: 'backend', skak: {} };
export const indlaes = d => { if (d) for (const k in S) if (d[k]) S[k] = typeof S[k] === 'object' ? { ...S[k], ...d[k] } : d[k]; };
try { indlaes(JSON.parse(localStorage.getItem('kodesaga1'))); } catch {}
export const gem = () => { try { localStorage.setItem('kodesaga1', JSON.stringify(S)); } catch {} gemFil(); };
// Kører siden via start.py, gemmes alt også i fremgang.json på computeren.
let fil = false, filT;
const sendFil = () => { clearTimeout(filT); filT = null; fetch('api/fremgang', { method: 'PUT', body: JSON.stringify(S) }).catch(() => toast('Kode GP er stoppet. Start den igen, så din fremgang bliver gemt i filen.')); };
const gemFil = () => { if (fil) { clearTimeout(filT); filT = setTimeout(sendFil, 500); } };
const flet = (a, b) => a ? { t: Math.min(a.t, b.t), xp: Math.max(a.xp, b.xp), kode: a.kode || b.kode, rep: [...new Set([...(a.rep || []), ...(b.rep || [])])].sort() } : { t: b.t, xp: b.xp, kode: b.kode || '', rep: [...(b.rep || [])] };
export async function hentFil() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const r = await fetch('api/fremgang'); if (!r.ok) return;
  const d = await r.json(), her = S.l;
  indlaes({ ...d, l: null }); S.l = { ...her };
  for (const id in d.l || {}) S.l[id] = flet(her[id], d.l[id]);
  fil = true; gem();
  addEventListener('pagehide', () => { if (filT) fetch('api/fremgang', { method: 'PUT', body: JSON.stringify(S), keepalive: true }).catch(() => {}); });
}
let db = null, base = null;
const skyKoe = {};
export const sky = id => { if (db && S.l[id]) skyKoe[id] = (skyKoe[id] || Promise.resolve()).then(() => db.doc(base + '/' + id).set({ id, ...S.l[id] })).catch(() => {}); };
// vedNyt bliver kaldt, hvis der lå fremgang i skyen.
export async function forbindSky(vedNyt) {
  const bruger = await window.claude?.use?.('user'), d = await window.claude?.use?.('db');
  const uid = bruger && d && await bruger.id();
  if (!uid) return;
  const sti = 'data/users/' + uid, snap = await d.collection(sti).get();
  const der = {};
  snap.docs.forEach(x => { const v = x.data(); if (v && v.id) der[v.id] = v; });
  for (const id in der) {
    S.l[id] = flet(S.l[id], der[id]);
  }
  db = d; base = sti; gem();
  if (!snap.metadata?.fromCache) for (const id in S.l) if (!der[id] || (S.l[id].rep || []).length > (der[id].rep || []).length) sky(id);
  if (Object.keys(der).length) vedNyt();
}
