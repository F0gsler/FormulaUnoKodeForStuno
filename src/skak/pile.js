// Egne pile og markeringer på brættet: højreklik og træk for en pil, højreklik på et felt for en markering.
// På en skærm uden mus slår man tegning til med en knap. Et almindeligt tryk sletter det hele.
import { feltXY, pilForm } from './braet.js';

const FARVE = e => e.shiftKey ? '#2fae60' : e.ctrlKey || e.metaKey ? '#e8112d' : e.altKey ? '#2f8cff' : '#ffa01f';
export const feltVed = (rod, e, vendt) => { const r = rod.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : vendt ? 63 - (x + y * 8) : x + y * 8; };

// tavle: { liste, tegner } hører til siden, så pilene overlever, at brættet bliver tegnet igen.
export const nyTavle = () => ({ liste: [], tegner: false });
export function visPile(rod, tavle, vendt, kladde) {
  rod.querySelector('.egne').innerHTML = [...tavle.liste, ...(kladde ? [kladde] : [])].map(p => { if (p.fra !== p.til) return pilForm(p.fra, p.til, vendt, p.farve); const [x, y] = feltXY(p.fra, vendt); return `<rect x="${x + 2}" y="${y + 2}" width="41" height="41" rx="3" fill="${p.farve}" fill-opacity=".35" stroke="${p.farve}" stroke-width="3"/>`; }).join('');
}
export function tegnPile(rod, tavle, vendt) {
  let start = -1, farve = ''; const vis = k => visPile(rod, tavle, vendt(), k);
  rod.addEventListener('contextmenu', e => e.preventDefault());
  rod.addEventListener('pointerdown', e => {
    if (e.button === 2 || (tavle.tegner && e.button === 0)) { e.stopImmediatePropagation(); e.preventDefault(); start = feltVed(rod, e, vendt()); farve = FARVE(e); try { rod.setPointerCapture(e.pointerId); } catch { /* pegeredskabet er allerede sluppet */ } }
    else if (e.button === 0 && tavle.liste.length) { tavle.liste = []; vis(); }
  }, true);
  rod.addEventListener('pointermove', e => { if (start < 0) return; e.stopImmediatePropagation(); const til = feltVed(rod, e, vendt()); vis(til >= 0 && til !== start ? { fra: start, til, farve } : null); }, true);
  const slip = e => {
    if (start < 0) return; e.stopImmediatePropagation(); const fra = start, til = e.type === 'pointerup' ? feltVed(rod, e, vendt()) : -1; start = -1;
    if (til >= 0) { const i = tavle.liste.findIndex(p => p.fra === fra && p.til === til), samme = i >= 0 && tavle.liste[i].farve === farve; if (i >= 0) tavle.liste.splice(i, 1); if (!samme) tavle.liste.push({ fra, til, farve }); }
    vis();
  };
  rod.addEventListener('pointerup', slip, true); rod.addEventListener('pointercancel', slip, true); rod.classList.toggle('tegner', tavle.tegner); vis();
}
