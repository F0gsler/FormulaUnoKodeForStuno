// Klarede lektioner, der skal hentes frem af hukommelsen igen.
import { S } from '../fremgang.js';
import { find } from '../lektioner.js';
import { M, TEGN, esc } from '../ui.js';
import { repeterNaeste } from './lektion.js';

export function visRepeter() {
  const nu = Date.now(), dag = 864e5;
  // Afstanden vokser for hver repetition: 1, 3, 7, 16, 35 dage
  const r = Object.keys(S.l).filter(id => find[id]).map(id => { const x = S.l[id], n = (x.rep || []).length, sen = Math.max(x.t, ...(x.rep || [])); return { l: find[id], sen, forf: sen + [1, 3, 7, 16, 35][Math.min(n, 4)] * dag }; }).sort((a, b) => a.forf - b.forf);
  const klar = r.filter(x => x.forf <= nu + dag / 4).slice(0, 5), n = r.find(x => x.forf > nu + dag / 4);
  M.innerHTML = `<div class="bred"><h1>Repetér det, du er ved at glemme</h1><p style="max-width:66ch">Du husker bedst det, du henter frem af hukommelsen, lige før det forsvinder. Klarede lektioner dukker op her efter 1, 3, 7, 16 og 35 dage. Du løser dem forfra og får 5 XP.</p>
  ${klar.length ? `<ol class="lekt">${klar.map(x => `<li><a href="#l-${x.l.id}" data-r="${x.l.id}">${TEGN.tom}<span>${esc(x.l.navn)}</span><span>${esc(x.l.kursus.kort)}</span></a></li>`).join('')}</ol>` : `<p><b>${r.length ? 'Intet at repetere lige nu.' : 'Her er tomt endnu.'}</b> ${n ? `Næste er ${esc(n.l.navn)} den ${new Date(n.forf).toLocaleDateString('da-DK', { day: 'numeric', month: 'long' })}.` : 'Klar din første lektion, så kommer den tilbage i morgen.'}</p><a class="knap prim" href="#sti">Gå til stien</a>`}</div>`;
  M.querySelectorAll('[data-r]').forEach(a => a.onclick = () => { repeterNaeste(a.dataset.r); });
}
