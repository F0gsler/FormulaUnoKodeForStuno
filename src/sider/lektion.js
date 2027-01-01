// En lektion: teksten, editoren eller quizzen, og testene.
import { SQL_DATA } from '../kurser.js';
import { S, gem, sky } from '../fremgang.js';
import { naesteI, sti } from '../lektioner.js';
import { dagKey, stat, tal } from '../tal.js';
import { cm, editor, lukEditor, markFejl } from '../editor.js';
import { koer, varm } from '../koer.js';
import { md } from '../markdown.js';
import { hjaelp } from '../hjaelp.js';
import { udHtml } from '../resultat.js';
import { SIMUL } from '../sprog.js';
import { $, M, TEGN, esc, toast } from '../ui.js';

let repeterId = null;
export const repeterNaeste = id => { repeterId = id; }; // den næste visning af lektionen er en repetition

export function visLektion(l) {
  const c = l.kursus, rep = repeterId === l.id; repeterId = null;
  const i = c.lekt.indexOf(l), foer = c.lekt[i - 1], efter = c.lekt[i + 1];
  document.body.classList.add('arbejd');
  M.innerHTML = `<div class="rum"><section class="tekst"><div class="indh"><div class="linje" style="padding:0"><a href="#k-${c.id}">${esc(c.navn)}</a><span class="mat">${i + 1} af ${c.lekt.length}</span></div>
  <h1>${esc(l.navn)}</h1>${rep ? '<p class="mat">Repetition: prøv uden at kigge i din gamle løsning.</p>' : ''}${md(l.tekst)}${l.foer ? `<details class="givet"><summary>Givet kode, du kan bruge</summary><pre><code>${esc(l.foer)}</code></pre></details>` : ''}${c.sprog === 'cs' && !l.quiz ? `<p class="mat simul">${SIMUL}</p>` : ''}
  <div class="hjaelp" id="hjaelp"></div></div></section>
  <section class="arb">${l.quiz ? `<div class="ud quiz" id="ud"></div>` : `<div class="ed" id="ed"></div><div class="linje"><button class="prim" id="aflever">Aflever</button><button id="koer">Kør</button><button class="sk" id="nulstil">Nulstil</button></div><div class="ud" id="ud" aria-live="polite"><p class="mat"><b>Kør</b> viser, hvad koden gør. <b>Aflever</b> tester den. Prøv at gætte resultatet, før du kører.</p></div>`}
  <div class="linje">${foer ? `<a class="knap" href="#l-${foer.id}">Forrige</a>` : ''}${efter ? `<a class="knap sk" href="#l-${efter.id}">Næste</a>` : ''}</div></section></div>`;
  $('.tekst').scrollTop = 0; hjaelp(l);

  const sejr = r => {
    const gl = S.l[l.id], foerNiv = tal().niv; let plus = 0;
    if (!gl) { plus = S.facit[l.id] ? Math.round(l.xp / 4) : l.xp; S.l[l.id] = { t: Date.now(), xp: plus, kode: cm ? cm.getValue() : '', rep: [] }; }
    else { if (cm) gl.kode = cm.getValue(); const sen = Math.max(gl.t, ...(gl.rep || [])); if (dagKey(sen) !== dagKey(Date.now())) { gl.rep = [...(gl.rep || []), Date.now()]; plus = 5; } }
    gem(); sky(l.id); stat(); hjaelp(l);
    const t = tal(); if (t.niv > foerNiv) toast(`Niveau ${t.niv}: du er nu ${t.titel}`);
    const nl = efter || naesteI(sti());
    return `<div class="sejr"><h3>${l.quiz ? 'Rigtigt!' : 'Alle tests består!'}</h3><p>${plus ? `+${plus} XP. ` : ''}${l.quiz ? '' : 'Kan du forklare med dine egne ord, hvorfor det virker?'}</p>${nl ? `<a class="knap" href="#l-${nl.id}">Næste: ${esc(nl.navn)}</a>` : `<a class="knap" href="#sti">Tilbage til stien</a>`}</div>`;
  };

  if (l.quiz) {
    lukEditor(); const o = $('#ud'), valgt = new Set(); 
    const tegn = (s = '') => {
      o.innerHTML = `${s}<p><b>Vælg et svar</b></p>` + l.quiz.map((q, i) => `<button data-i="${i}" class="${valgt.has(i) ? q.ok ? 'ja' : 'nej' : ''}">${md(q.svar).replace(/^<p>|<\/p>$/g, '')}</button>${valgt.has(i) ? md(q.fordi) : ''}`).join('');
      o.querySelectorAll('button').forEach(b => b.onclick = () => { const i = +b.dataset.i, q = l.quiz[i]; if (valgt.has(i)) return; valgt.add(i); if (!q.ok) { S.forsoeg[l.id] = (S.forsoeg[l.id] || 0) + 1; gem(); } tegn(q.ok ? sejr() : ''); if (q.ok) o.scrollTop = 0; });
    }; tegn(); return;
  }
  const gemt = S.l[l.id]?.kode; let kladde = !rep;
  editor($('#ed'), c.sprog, rep ? l.start : S.kladde[l.id] ?? (gemt || l.start), v => { if (kladde) { S.kladde[l.id] = v; gem(); } });
  varm(c.sprog);
  const kald = async test => {
    const kode = cm.getValue(), o = $('#ud'), kn = [$('#koer'), $('#aflever')], min = cm;
    kn.forEach(b => b.disabled = true); o.innerHTML = '<p class="mat">Kører …</p>';
    const r = await koer({ sprog: c.sprog, kode, data: SQL_DATA, check: l.check, foer: l.foer, ...(test ? { test: l.test, prep: l.prep, sol: l.sol, ordered: l.ordered, cols: l.cols } : {}) });
    if (cm !== min) return;
    kn.forEach(b => b.disabled = false); markFejl(r.fejl);
    let t = [];
    if (test && !r.fejl) {
      t = [...(r.test || [])];
      if (l.out != null) { const p = s => s.trim().split('\n').map(x => x.trimEnd()).join('\n'); t.unshift({ navn: 'Udskriften er rigtig', ok: p(r.ud) === p(l.out), fik: (r.ud.trim() || 'ingenting') + '\nforventede:\n' + l.out }); }
      const ren = kode.replace(c.sprog === 'py' ? /#.*$/gm : c.sprog !== 'sql' ? /\/\/.*$/gm : /--.*$/gm, '');
      for (const [re, b] of l.need) t.push({ navn: b, ok: new RegExp(re).test(ren) }); 
      for (const [re, b] of l.forbid) t.push({ navn: b, ok: !new RegExp(re).test(ren) });
    }
    const alt = test && !r.fejl && t.every(x => x.ok);
    if (test && !alt) { S.forsoeg[l.id] = (S.forsoeg[l.id] || 0) + 1; gem(); }
    o.innerHTML = (alt ? sejr() : '') + (t.length ? `<ul class="t">${t.map(x => `<li>${x.ok ? TEGN.ja : TEGN.nej}<div>${x.navn ? esc(x.navn) : `<code>${esc(x.udtryk)}</code>`}${x.ok ? '' : `<small>${x.svar ? `Forventede <code>${esc(x.svar)}</code>, ` : ''}${x.fik ? (x.fejl ? 'fejlede: ' : 'fik ') + `<code style="white-space:pre-wrap">${esc(x.fik)}</code>` : ''}</small>`}</div></li>`).join('')}</ul>` : '') + udHtml(r, c.sprog);
    o.scrollTop = 0; if (!alt) hjaelp(l); if (innerWidth < 861) o.scrollIntoView({ block: 'nearest' });
  };
  $('#koer').onclick = () => kald(false); $('#aflever').onclick = () => kald(true);
  $('#nulstil').onclick = () => { cm.setValue(l.start); toast('Startkoden er tilbage. Fortryd med Ctrl+Z i editoren.'); };
}
