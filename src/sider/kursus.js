// Et kursus med dets kapitler og lektioner.
import { S } from '../fremgang.js';
import { klaret } from '../lektioner.js';
import { SPROG } from '../sprog.js';
import { M, TEGN, esc } from '../ui.js';

export function visKursus(c) {
  const n = c.lekt.find(l => !S.l[l.id]);
  M.innerHTML = `<div class="bred"><h1>${esc(c.navn)}</h1><p style="max-width:66ch">${esc(c.om)}</p><p class="mat">${c.lekt.length} lektioner i ${SPROG[c.sprog][0]}, ${klaret(c)} klaret</p>
  ${n ? `<p><a class="knap prim" href="#l-${n.id}">${klaret(c) ? 'Fortsæt' : 'Begynd'}: ${esc(n.navn)}</a></p>` : ''}<br>
  ${c.kap.map(k => `<h2>${esc(k.navn)}</h2><ol class="lekt">${k.lektioner.map(l => `<li><a class="${l === n ? 'naeste' : ''}" href="#l-${l.id}">${S.l[l.id] ? TEGN.ja : TEGN.tom}<span>${esc(l.navn)}</span><span>${l.quiz ? 'Quiz, ' : ''}${l.xp} XP</span></a></li>`).join('')}</ol>`).join('')}</div>`;
}
