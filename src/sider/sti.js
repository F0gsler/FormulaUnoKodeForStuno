// Forsiden: banen, dagens mål og stiens kurser.
import { STIER } from '../kurser.js';
import { S, gem } from '../fremgang.js';
import { klaret, kursus, naesteI, sti } from '../lektioner.js';
import { MAAL, tal } from '../tal.js';
import { $, M, esc } from '../ui.js';
import { scene } from './scene.js';
import { visStilling } from './stilling.js';

let ro;
export const stopScene = () => ro?.disconnect();
export function visSti() {
  const s = sti(), l = naesteI(s), t = tal(), start = Object.keys(S.l).length;
  M.innerHTML = `<svg class="scene" role="group" aria-label="Banen med stiens kurser"></svg><div class="bred"><div class="top"><div>
  <div class="faner" role="group" aria-label="Vælg sti">${STIER.map(x => `<button data-sti="${x.id}" aria-pressed="${x === s}">${x.navn}</button>`).join('')}</div>
  <h1>${start ? 'Tilbage på banen' : 'Lær at kode, én opgave ad gangen'}</h1><p>${s.om}</p>
  ${l ? `<a class="knap prim" href="#l-${l.id}">${start ? 'Fortsæt' : 'Begynd'}: ${esc(l.navn)}</a>` : '<p><b>Du har klaret hele stien.</b> Vælg en ny, eller repetér det, du har lært.</p>'}</div>
  <div class="maal"><p><b>Dagens mål:</b> ${t.idag} af ${MAAL} XP</p><i><b style="width:${Math.min(100, t.idag / MAAL * 100)}%"></b></i><p class="mat">${t.idag >= MAAL ? 'Nået. Godt kørt!' : 'Cirka to-tre opgaver. Lidt hver dag slår meget på én gang.'}</p></div></div>
  <ol class="kurs">${s.kurser.map(id => { const c = kursus(id), k = klaret(c); return `<li><a href="#k-${id}"><div><h3>${esc(c.navn)}</h3><p>${esc(c.om)}</p></div><div>${k} af ${c.lekt.length} klaret<i><b style="width:${k / c.lekt.length * 100}%"></b></i></div></a></li>`; }).join('')}</ol><section id="stilling" aria-label="VM-stillingen"></section></div>`;
  visStilling($('#stilling'));
  M.querySelectorAll('[data-sti]').forEach(b => b.onclick = () => { S.sti = b.dataset.sti; gem(); visSti(); $(`[data-sti=${S.sti}]`).focus({ preventScroll: true }); });
  const v = $('.scene'), tegn = () => { if (v.clientWidth) v.innerHTML = scene(v.clientWidth, v.clientHeight, s); };
  ro?.disconnect(); ro = new ResizeObserver(tegn); ro.observe(v);
}
