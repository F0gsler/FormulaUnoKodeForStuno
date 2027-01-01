// Legepladsen: fri kode uden tests.
import { SQL_DATA } from '../kurser.js';
import { S, gem } from '../fremgang.js';
import { cm, editor, markFejl } from '../editor.js';
import { koer, varm } from '../koer.js';
import { udHtml } from '../resultat.js';
import { LEG, SIMUL, SPROG } from '../sprog.js';
import { $, M } from '../ui.js';

export function visLeg() {
  let sp = S.kladde._sprog || 'py'; document.body.classList.add('arbejd');
  M.innerHTML = `<div class="rum"><section class="tekst"><div class="indh"><h1>Legeplads</h1><p>Her er ingen opgave og ingen tests. Prøv en idé af, eller find ud af, hvad der sker, <em>hvis</em> …</p>
  <p><label for="sprog">Sprog</label><br><select id="sprog">${Object.keys(SPROG).map(k => `<option value="${k}" ${k === sp ? 'selected' : ''}>${SPROG[k][0]}</option>`).join('')}</select></p><h3>Små projekter at prøve</h3><ul><li>Et program, der vender en tekst om og tjekker, om den er ens forfra og bagfra.</li><li>En lommeregner, der tager en tekst som <code>"3 + 4"</code> og giver svaret.</li><li>Tegn en trekant af stjerner i en valgfri højde.</li><li>SQL: Hvilket hold har vundet flest præmier?</li><li>Python: Hent <code>https://api.kodegp.test/vejr?bane=Spa</code> med <code>requests</code>, og skriv en lille vejrudsigt for løbet.</li></ul><p class="mat">${SIMUL}</p><p class="mat">Python kører i en udgave til browseren. Næsten alt fra kurserne virker, men af pakker udefra findes kun <code>requests</code>, og <code>input()</code> virker ikke.</p></div></section>
  <section class="arb"><div class="ed" id="ed"></div><div class="linje"><button class="prim" id="koer">Kør</button><span class="mat">Ctrl+Enter</span></div><div class="ud" id="ud" aria-live="polite"></div></section></div>`;
  const op = () => { $('#ed').innerHTML = ''; editor($('#ed'), sp, S.kladde['_' + sp] ?? LEG[sp], v => { S.kladde['_' + sp] = v; gem(); }); $('#ud').innerHTML = ''; varm(sp); };
  $('#sprog').onchange = e => { sp = S.kladde._sprog = e.target.value; gem(); op(); };
  $('#koer').onclick = async () => { const b = $('#koer'), min = cm, s = sp; b.disabled = true; $('#ud').innerHTML = '<p class="mat">Kører …</p>'; const r = await koer({ sprog: s, kode: cm.getValue(), data: SQL_DATA }); b.disabled = false; if (cm !== min) return; markFejl(r.fejl); $('#ud').innerHTML = udHtml(r, s); };
  op();
}
