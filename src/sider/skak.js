// Skak: siden med åbningerne, og siden, hvor man ser en åbning træk for træk eller øver den.
import { AABNINGER } from '../skak/aabninger.js';
import { BRIKKER, braet, flyt, opstil, pil } from '../skak/braet.js';
import { flytSelv } from '../skak/flyt-selv.js';
import { NAVN, medOrd, traekliste } from '../skak/ord.js';
import { nyTavle, tegnPile, visPile } from '../skak/pile.js';
import { spil, startstilling, status } from '../skak/regler.js';
import { S } from '../fremgang.js';
import { skakScene } from './scene.js';
import { md } from '../markdown.js';
import { $, M } from '../ui.js';

export const aabning = id => AABNINGER.find(a => a.id === id);
const stillinger = l => l.traek.reduce((r, [t]) => [...r, spil(r.at(-1), t)], [startstilling()]);

let ro;
// Skaksiden: billedet, spillet mod computeren og åbningerne.
export function visSkak() {
  const gruppe = (navn, om, hvid) => `<h2>${navn}</h2><p class="mat">${om}</p><ul class="aabn">${AABNINGER.filter(a => a.hvid === hvid).map(a =>
    `<li><a href="#a-${a.id}">${braet(stillinger(a.linjer[0]).at(-1), !hvid, '')}<div><h3>${a.navn}</h3><p>${a.kort}</p></div></a></li>`).join('')}</ul>`;
  M.innerHTML = `<svg class="scene" role="img" aria-label="Skakbrikker på målstregen"></svg><div class="bred">${BRIKKER}<h1>Skak</h1><p>Spil mod computeren, eller lær en åbning træk for træk. Du får at vide, hvorfor hvert træk bliver spillet, og hvordan modstanderen forsvarer sig.</p><div class="modcomp"><div><h2>Spil mod computeren</h2><p class="mat">Tre niveauer, hint og fortryd. Du kan se, hvilken åbning du er på vej ind i.</p></div><a class="knap prim" href="#spil">${S.skak.traek?.length ? 'Fortsæt spillet' : 'Spil'}</a></div>`
    + gruppe('Når du har hvid', 'Du bestemmer retningen. Vælg én, og spil den igen og igen.', true) + gruppe('Når du har sort', 'Dit svar på hvids første træk, e4 eller d4.', false) + '</div>';
  const v = $('.scene'); ro?.disconnect(); ro = new ResizeObserver(() => { if (v.clientWidth) v.innerHTML = skakScene(v.clientWidth, v.clientHeight); }); ro.observe(v);
}

let ur, taster;
export const stopSkak = () => { ro?.disconnect(); clearTimeout(ur); ur = null; removeEventListener('keydown', taster); };
export function visAabning(a) {
  // oev: null, eller { fejl: fejl på dette træk, rigtige: træk fundet i første forsøg, mine: i alt, vent: computerens tur }
  let l, nr, st, vendt = !a.hvid, oev = null, haand, jeg; const tavle = nyTavle();
  M.innerHTML = `${BRIKKER}<div class="bred skak"><section class="spil"><div id="braet"></div><div class="linje"><button id="foerst" aria-label="Til start">⏮</button><button id="tilbage" aria-label="Et træk tilbage">◀</button><button class="prim" id="frem">Næste træk</button><button id="afspil">Afspil</button><button id="vis" hidden>Vis trækket</button><button id="forfra" hidden>Forfra</button><button class="sk" id="pile" aria-pressed="false" aria-label="Tegn pile">Pile</button><button id="vend" aria-label="Vend brættet">Vend</button></div></section>
  <section><p><a href="#skak">Skak</a> <span class="mat">Du har ${a.hvid ? 'hvid' : 'sort'}</span></p><h1>${a.navn}</h1>
  <div class="faner" role="group" aria-label="Vælg variant">${a.linjer.map((x, i) => `<button data-i="${i}">${x.navn}</button>`).join('')}</div>
  <p class="oev"><button id="oev" aria-pressed="false">Øv selv</button></p>
  <div class="teori" aria-live="polite"></div><ol class="traek"></ol></section>
  <section class="om"><div><h2>Hvorfor spille den?</h2>${md(a.hvorfor)}</div><div><h2>Planen</h2><ul>${a.plan.map(p => `<li>${md(p).slice(3, -4)}</li>`).join('')}</ul></div><div><h2>Pas på</h2>${md(a.pas)}</div></section></div>`;

  const forklar = n => { const [t, hvorfor] = l.traek[n - 1]; return `<small>${n % 2 ? 'Hvid' : 'Sort'}, træk ${Math.ceil(n / 2)}</small><h3>${medOrd(t)}</h3>${md(hvorfor)}`; };
  const marker = () => {
    M.querySelectorAll('.traek button').forEach((b, i) => i + 1 === nr ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    const nu = $('.traek [aria-current]'), boks = $('.traek'); boks.scrollTop = nu ? nu.offsetTop - boks.clientHeight / 2 : 0;
  };
  const stil = straks => { tavle.liste = []; visPile($('.braet'), tavle, vendt); flyt($('.braet'), st[nr], vendt, { status: status(st[nr]), straks, visPil: !oev }); };
  const vis = n => {
    nr = Math.max(0, Math.min(l.traek.length, n)); stil();
    $('.teori').innerHTML = nr ? forklar(nr) : `<small>Teori</small><h3>Idéen</h3>${md(l.intro)}`;
    $('#frem').textContent = nr === l.traek.length ? 'Forfra' : nr ? 'Næste træk' : 'Første træk'; $('#tilbage').disabled = $('#foerst').disabled = !nr;
    marker();
  };
  const stop = () => { clearTimeout(ur); ur = null; $('#afspil').textContent = 'Afspil'; };
  const gaa = n => { stop(); vis(n); };
  // Hvert træk bliver stående, til man kan nå at læse forklaringen.
  const videre = () => { ur = setTimeout(() => { vis(nr + 1); nr < l.traek.length ? videre() : stop(); }, 1800 + 50 * (l.traek[nr - 1]?.[1] || l.intro).length); };
  const tegn = () => {
    $('#braet').innerHTML = braet(st[nr], vendt, `Skakbræt med ${a.navn}`); tegnPile($('.braet'), tavle, () => vendt); stil(true);
    haand = oev && flytSelv($('.braet'), { stilling: () => st[nr], vendt: () => vendt, maa: () => oev && !oev.vent && nr < l.traek.length && st[nr].hvid === jeg, paa: gaet });
  };

  // Øvelsen: brugeren finder sin egen sides træk, og modstanderen svarer af sig selv.
  const oevTekst = h => { $('.teori').innerHTML = h; };
  const oevVis = () => { stil(); $('.traek').innerHTML = traekliste(l.traek.slice(0, nr).map(t => t[0])); marker(); $('#vis').disabled = oev.vent || nr === l.traek.length; };
  const faerdig = () => oevTekst(`<small>Færdig</small><h3>${oev.rigtige === oev.mine ? 'Fejlfrit! Du kan den udenad' : 'Du kom hele vejen igennem'}</h3><p>${oev.rigtige} af ${oev.mine} træk fandt du i første forsøg. ${oev.rigtige === oev.mine ? 'Prøv den anden variant, eller spil den mod computeren.' : 'Tag den forfra, til den sidder.'}</p>`);
  const modstander = (foer = '') => {
    if (nr === l.traek.length) { ur = setTimeout(faerdig, foer ? 2500 : 0); return; }
    oev.vent = true; $('#vis').disabled = true;
    ur = setTimeout(() => { nr++; oev.vent = false; oevVis(); oevTekst(foer + forklar(nr) + (nr < l.traek.length ? '<p><b>Din tur.</b></p>' : '')); if (nr === l.traek.length) ur = setTimeout(faerdig, 4000); }, 900);
  };
  const gaet = t => {
    const [fra, til] = st[nr + 1].sidste;
    if (t.fra === fra && t.til === til) {
      if (!oev.fejl) oev.rigtige++; oev.fejl = 0; nr++; oevVis();
      const ros = `<p class="rigtigt"><b>Rigtigt: ${medOrd(l.traek[nr - 1][0])}.</b> ${md(l.traek[nr - 1][1]).slice(3, -4)}</p>`; oevTekst(ros); modstander(ros);
    } else {
      oev.fejl++; stil(); const navn = NAVN[st[nr].b[fra].type].toLowerCase(), rokade = l.traek[nr][0].startsWith('O');
      if (oev.fejl > 1) pil($('.braet'), [fra, til], vendt, '#1f9d57');
      oevTekst(`<small>Prøv igen</small><h3>Det er ikke trækket i denne åbning</h3><p>${oev.fejl > 1 ? 'Følg den grønne pil.' : rokade ? 'Tænk på kongens sikkerhed.' : `Trækket kan være lovligt, men åbningen vil noget andet. Kig efter ${navn === 'tårn' ? 'et' : 'en'} ${navn}.`}</p>`);
    }
  };
  const startOev = () => {
    stop(); nr = 0; oev = { fejl: 0, rigtige: 0, mine: st.slice(0, -1).filter(s => s.hvid === jeg).length, vent: false }; vendt = !jeg; tegn(); opstil($('.braet')); oevVis();
    oevTekst(`<small>Øvelse</small><h3>Du har ${jeg ? 'hvid' : 'sort'}</h3><p>Flyt brikkerne, som åbningen vil have det. ${jeg ? 'Du begynder.' : 'Hvid begynder.'}</p>`); if (!jeg) modstander();
  };
  const skift = paa => {
    oev = null; stop(); for (const id of ['foerst', 'tilbage', 'frem', 'afspil']) $('#' + id).hidden = paa; for (const id of ['vis', 'forfra']) $('#' + id).hidden = !paa;
    $('#oev').textContent = paa ? 'Stop øvelsen' : 'Øv selv'; $('#oev').setAttribute('aria-pressed', paa);
    if (paa) return startOev();
    nr = 0; tegn(); $('.traek').innerHTML = traekliste(l.traek.map(t => t[0])); vis(0);
  };
  const vaelg = i => {
    const paa = !!oev; l = a.linjer[i]; st = stillinger(l); jeg = i ? !a.hvid : a.hvid; // den anden variant er set fra modstanderens side
    M.querySelectorAll('.skak .faner button').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); skift(paa);
  };

  $('.skak .faner').onclick = e => { const b = e.target.closest('button'); if (b) vaelg(+b.dataset.i); };
  $('.traek').onclick = e => { const b = e.target.closest('button'); if (b && !oev) gaa(+b.dataset.n); };
  $('#foerst').onclick = () => gaa(0); $('#tilbage').onclick = () => gaa(nr - 1); $('#frem').onclick = () => gaa(nr === l.traek.length ? 0 : nr + 1);
  $('#pile').onclick = () => { tavle.tegner = !tavle.tegner; $('#pile').setAttribute('aria-pressed', tavle.tegner); $('.braet').classList.toggle('tegner', tavle.tegner); };
  $('#vend').onclick = () => { vendt = !vendt; tegn(); };
  $('#afspil').onclick = () => { if (ur) return stop(); if (nr === l.traek.length) vis(0); $('#afspil').textContent = 'Pause'; videre(); };
  $('#oev').onclick = () => skift(!oev); $('#forfra').onclick = startOev;
  $('#vis').onclick = () => { oev.fejl = Math.max(1, oev.fejl); haand.ryd(); pil($('.braet'), st[nr + 1].sidste, vendt, '#1f9d57'); };
  taster = e => { if (oev || e.ctrlKey || e.altKey || e.metaKey) return; if (e.key === 'ArrowRight' && nr < l.traek.length) { e.preventDefault(); gaa(nr + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); gaa(nr - 1); } };
  addEventListener('keydown', taster); vaelg(0);
}
