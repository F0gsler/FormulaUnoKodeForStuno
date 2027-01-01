// Hjælp til en lektion: hints i trin og løsningen.
import { $, esc } from './ui.js';
import { md } from './markdown.js';
import { S, gem } from './fremgang.js';

export function hjaelp(l) {
  const el = $('#hjaelp'); if (!el) return;
  if (l.quiz) { el.innerHTML = '<h2>Sidder du fast?</h2><p class="mat">Et forkert svar koster ikke noget. Læs begrundelsen, og prøv igen.</p>'; return; }
  const n = S.hint[l.id] || 0, klaret = S.l[l.id], vist = S.facit[l.id];
  const aaben = klaret || (S.forsoeg[l.id] || 0) >= 3 || n >= l.hint.length;
  el.innerHTML = `<h2>Sidder du fast?</h2>
  ${l.hint.slice(0, n).map(h => `<div class="hint">${md(h)}</div>`).join('')}
  <div class="linje" style="padding:8px 0">${n < l.hint.length ? `<button id="hintk">${n ? 'Et hint mere' : 'Giv mig et hint'} (${n + 1} af ${l.hint.length})</button>` : ''}
  ${aaben && !vist ? `<button id="facit">Vis løsningen${klaret ? '' : ' (kun ¼ XP)'}</button>` : ''}</div>
  ${aaben ? '' : '<p class="mat">Løsningen kan åbnes efter tre afleveringer eller alle hints. Hints er gratis.</p>'}
  ${vist ? `<p><b>En mulig løsning.</b> Læs den linje for linje, luk den i hovedet, og skriv din egen.</p><pre><code>${esc(l.sol)}</code></pre>` : ''}`;
  if ($('#hintk')) $('#hintk').onclick = () => { S.hint[l.id] = n + 1; gem(); hjaelp(l); $('#hintk')?.focus({ preventScroll: true }); };
  if ($('#facit')) $('#facit').onclick = () => { S.facit[l.id] = 1; gem(); hjaelp(l); };
}
