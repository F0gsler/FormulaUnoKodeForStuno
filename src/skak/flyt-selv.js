// Lader brugeren flytte brikkerne: træk dem, tryk på felterne, eller brug piletasterne og Enter.
import { feltXY, plads } from './braet.js';
import { feltVed } from './pile.js';
import { lovlige } from './regler.js';
import { NAVN, brikIkon } from './ord.js';

// stilling(): den aktuelle stilling. vendt(): står sort nederst? maa(): er det brugerens tur? paa(træk) kaldes med et lovligt træk.
export function flytSelv(rod, { stilling, vendt, maa, paa }) {
  let valgt = null, traek = null, markoer = null, over = null;
  const boks = rod.parentElement, prik = rod.querySelector('.prik'), sig = document.createElement('div'), brikPaa = i => rod.querySelector(`.brik[data-felt="${i}"]`);
  sig.className = 'skjult'; sig.setAttribute('aria-live', 'polite'); boks.append(sig);
  rod.classList.add('kanflyttes'); rod.setAttribute('tabindex', '0'); rod.setAttribute('role', 'application');
  rod.setAttribute('aria-label', rod.getAttribute('aria-label') + '. Vælg felt med piletasterne, og tryk Enter for at tage og sætte en brik.');

  const vis = () => {
    const s = stilling(), kv = (i, ekstra) => { const [x, y] = feltXY(i, vendt()); return `<rect x="${x + 1.5}" y="${y + 1.5}" width="42" height="42" ${ekstra}/>`; };
    const maal = valgt === null ? [] : [...new Set(lovlige(s).filter(t => t.fra === valgt).map(t => t.til))];
    rod.querySelectorAll('.valgt').forEach(e => e.classList.remove('valgt')); if (valgt !== null) brikPaa(valgt)?.classList.add('valgt');
    prik.innerHTML = (valgt === null ? '' : kv(valgt, 'fill="none" stroke="#1f9d57" stroke-width="3"'))
      + maal.map(i => { const [x, y] = feltXY(i, vendt()); return s.b[i] ? `<circle cx="${x + 22.5}" cy="${y + 22.5}" r="19.5" fill="none" stroke="#1f9d57" stroke-width="4" opacity=".8"/>` : `<circle cx="${x + 22.5}" cy="${y + 22.5}" r="6.5" fill="#1f9d57" opacity=".8"/>`; }).join('')
      + (traek?.flyttet && traek.til >= 0 && traek.til !== valgt ? kv(traek.til, 'fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="3"') : '')
      + (markoer === null ? '' : kv(markoer, 'fill="none" stroke="#0a66ff" stroke-width="3" stroke-dasharray="6 4"'));
  };
  const vaelg = i => { valgt = i; vis(); };
  const egen = i => maa() && stilling().b[i]?.hvid === stilling().hvid;
  const hjem = (el, i) => { const nu = getComputedStyle(el).transform, maal = plads(i, vendt()); el.classList.remove('sat'); if (el.style.transform === maal) return; el.style.transform = maal; el.animate([{ transform: nu }, { transform: maal }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };
  const forsoeg = async til => {
    const fra = valgt, el = brikPaa(fra), m = lovlige(stilling()).filter(t => t.fra === fra && t.til === til); valgt = null; vis();
    if (!m.length) { if (el) hjem(el, fra); return false; }
    if (m.length > 1) el.style.transform = plads(til, vendt());
    const t = m.length > 1 ? await spoerg(m) : m[0]; if (t && maa()) paa(t); return !!t;
  };
  // En bonde er nået til enden: hvad skal den blive til?
  const spoerg = m => new Promise(svar => {
    const d = document.createElement('div'); d.className = 'bliv'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Vælg, hvad bonden bliver til');
    d.innerHTML = m.map((t, i) => `<button data-i="${i}" aria-label="${NAVN[t.bliv]}">${brikIkon(t.bliv, stilling().hvid)}</button>`).join('');
    d.onclick = e => { const b = e.target.closest('button'); if (b) { d.remove(); svar(m[b.dataset.i]); } };
    boks.append(d); d.querySelector('button').focus();
  });

  // Brikken følger efter markøren med lidt træghed og læner sig i fartens retning.
  const foelg = () => {
    if (!traek?.flyttet) return; const k = traek, r = rod.getBoundingClientRect(), f = r.width / 8, mx = k.px - r.left - f / 2, my = k.py - r.top - f * .62, dx = mx - k.x;
    k.x += dx * .38; k.y += (my - k.y) * .38; k.el.style.transform = `translate(${k.x}px, ${k.y}px)`; k.haeld += (Math.max(-16, Math.min(16, dx * .5)) - k.haeld) * .25;
    k.figur.style.transform = `translateY(-12%) scale(1.16) rotate(${k.haeld}deg)`; requestAnimationFrame(foelg);
  };
  const slip = () => { const k = traek; traek = null; if (!k) return; k.el.classList.remove('draget'); k.figur.style.transform = ''; if (k.flyttet) k.el.classList.add('sat'); return k; };
  rod.onpointerdown = e => {
    if (e.button || !maa() || boks.querySelector('.bliv')) return; markoer = null; const i = feltVed(rod, e, vendt());
    if (egen(i)) {
      const el = brikPaa(i); traek = { el, figur: el.querySelector('.figur'), fra: i, til: i, igen: valgt === i, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, flyttet: false, haeld: 0 }; vaelg(i); try { rod.setPointerCapture(e.pointerId); } catch { /* pegeredskabet er allerede sluppet */ }
    } else if (valgt !== null) forsoeg(i);
  };
  rod.onpointermove = e => {
    const i = feltVed(rod, e, vendt());
    if (!traek) { const o = e.pointerType === 'mouse' && egen(i) ? brikPaa(i) : null; if (o !== over) { over?.classList.remove('over'); o?.classList.add('over'); over = o; } return; }
    traek.px = e.clientX; traek.py = e.clientY; if (!traek.flyttet && Math.hypot(e.clientX - traek.x0, e.clientY - traek.y0) < 5) return;
    if (!traek.flyttet) { const [x, y] = feltXY(traek.fra, vendt()), f = rod.clientWidth / 360; Object.assign(traek, { flyttet: true, x: x * f, y: y * f }); traek.el.classList.add('draget'); requestAnimationFrame(foelg); }
    if (i !== traek.til) { traek.til = i; vis(); }
  };
  rod.onpointerleave = () => { over?.classList.remove('over'); over = null; };
  rod.onpointerup = e => { if (!traek) return; const t = slip(), til = feltVed(rod, e, vendt()); if (t.flyttet) { if (til === t.fra || til < 0) { hjem(t.el, t.fra); vaelg(null); } else forsoeg(til); } else if (t.igen) vaelg(null); };
  rod.onpointercancel = () => { const t = slip(); if (t) { hjem(t.el, t.fra); vaelg(null); } };
  rod.onkeydown = e => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
    if (d) {
      e.preventDefault(); e.stopPropagation(); const op = vendt() ? -d : d, nu = markoer ?? (stilling().hvid ? 52 : 12), ny = markoer === null ? nu : nu + op;
      if (ny >= 0 && ny < 64 && (Math.abs(d) === 8 || ny >> 3 === nu >> 3)) markoer = ny;
      const p = stilling().b[markoer]; sig.textContent = `${'abcdefgh'[markoer % 8]}${8 - (markoer >> 3)}${p ? `, ${p.hvid ? 'hvid' : 'sort'} ${NAVN[p.type].toLowerCase()}` : ''}`; vis();
    } else if ((e.key === 'Enter' || e.key === ' ') && markoer !== null) { e.preventDefault(); if (!maa()) return; if (egen(markoer)) vaelg(valgt === markoer ? null : markoer); else if (valgt !== null) forsoeg(markoer); }
    else if (e.key === 'Escape') { markoer = null; vaelg(null); }
  };
  rod.onblur = () => { markoer = null; vis(); };
  return { ryd: () => { const t = slip(); if (t) hjem(t.el, t.fra); valgt = null; vis(); boks.querySelector('.bliv')?.remove(); } };
}
