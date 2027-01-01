// Profilen: tal, de seneste fire uger og bedrifter.
import { KURSER } from '../kurser.js';
import { S } from '../fremgang.js';
import { alle, find, klaret } from '../lektioner.js';
import { dagFoer, tal } from '../tal.js';
import { M, TEGN } from '../ui.js';

export function visProfil() {
  const t = tal(), n = Object.keys(S.l).filter(id => find[id]).length, faerdige = KURSER.filter(c => klaret(c) === c.lekt.length);
  const B = [['Grønt lys', 'Klar din første lektion', n >= 1], ['Ti omgange', 'Klar 10 lektioner', n >= 10], ['Halvvejs i løbet', `Klar ${Math.ceil(alle.length / 2)} lektioner`, n >= alle.length / 2], ['Tre dage i træk', 'Lær noget tre dage i træk', t.stime >= 3], ['En uge i cockpittet', 'Lær noget syv dage i træk', t.stime >= 7], ['Mesterprøve', 'Bestå en mesterprøve', alle.some(l => /^Mester/.test(l.navn) && S.l[l.id])], ['På egne ben', 'Klar 5 opgaver uden hints eller løsning', alle.filter(l => !l.quiz && S.l[l.id] && !S.hint[l.id] && !S.facit[l.id]).length >= 5], ['Tosproget', 'Klar opgaver i to sprog', new Set(alle.filter(l => S.l[l.id]).map(l => l.kursus.sprog)).size >= 2], ['God hukommelse', 'Repetér 5 lektioner', Object.values(S.l).reduce((a, x) => a + (x.rep || []).length, 0) >= 5], ['Ternet flag', 'Fuldfør et helt kursus', faerdige.length > 0]];
  M.innerHTML = `<div class="bred"><h1>${t.titel}, niveau ${t.niv}</h1><p>${t.til} XP til næste niveau</p><div class="tal"><div><b>${t.xp}</b>XP i alt</div><div><b>${n}</b>af ${alle.length} lektioner</div><div><b>${t.stime}</b>${t.stime === 1 ? 'dag' : 'dage'} i træk</div><div><b>${faerdige.length}</b>${faerdige.length === 1 ? 'kursus' : 'kurser'} fuldført</div></div>
  <h2>De seneste fire uger</h2><div class="dage">${[...Array(28)].map((_, i) => { const x = t.d[dagFoer(27 - i)] || 0; return `<i role="img" aria-label="${dagFoer(27 - i)}: ${x} XP" title="${dagFoer(27 - i)}: ${x} XP" style="${x ? `background:color-mix(in srgb,var(--prim) ${Math.min(100, 35 + x)}%,var(--flade))` : ''}"></i>`; }).join('')}</div>
  <h2>Bedrifter</h2><ul class="bedr">${B.map(b => `<li class="${b[2] ? '' : 'nej'}">${b[2] ? TEGN.ja : TEGN.tom}<div><b>${b[0]}</b><small>${b[1]}</small></div></li>`).join('')}</ul></div>`;
}
