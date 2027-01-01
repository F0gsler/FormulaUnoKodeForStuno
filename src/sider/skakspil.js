// Spil skak mod computeren. Spillet ligger i S.skak, så man kan gå fra det og fortsætte senere.
import { S, gem } from '../fremgang.js';
import { BRIKKER, braet, flyt, opstil, pil } from '../skak/braet.js';
import { flytSelv } from '../skak/flyt-selv.js';
import { medOrd, traekliste } from '../skak/ord.js';
import { gaetAabning } from '../skak/navne.js';
import { nyTavle, tegnPile, visPile } from '../skak/pile.js';
import { noegle, skak, skriv, slut, spil, startstilling, status } from '../skak/regler.js';
import { NIVEAUER } from '../skak/taenk.js';
import { $, M } from '../ui.js';

let traad = null, nr = 0, besoeg = 0;
// Afbryder det, computeren er i gang med.
const afbryd = () => { traad?.terminate(); traad = null; nr++; };
export const stopSpil = () => { besoeg++; afbryd(); };
const spoerg = (s, niv, spillet, set) => new Promise((ok, fejl) => {
  traad ??= new Worker(new URL('../skak/computer.js', import.meta.url), { type: 'module' });
  const id = ++nr; traad.onmessage = e => { if (e.data.id === id) ok(e.data.san); }; traad.onerror = e => { e.preventDefault?.(); fejl(new Error('Computeren kunne ikke starte')); };
  traad.postMessage({ id, s, niv, spillet, set });
});
const SLUT = { pat: 'Pat. Den, der skal trække, har ingen lovlige træk og står ikke i skak.', gentagelse: 'Den samme stilling har været på brættet tre gange.', halvtreds: 'Der er gået 50 træk uden et slag eller et bondetræk.', brikker: 'Ingen af jer har brikker nok til at sætte mat.' };

export function visSpil() {
  if (!NIVEAUER[S.skak.niv]) S.skak.niv = 'let'; if (typeof S.skak.hvid !== 'boolean') S.skak.hvid = true;
  const mit = ++besoeg, aaben = () => mit === besoeg; // et sent svar må ikke ramme et spil, der er åbnet bagefter
  let st = [startstilling()], san = [], taenker = false, haand; const tavle = nyTavle();
  try { for (const t of S.skak.traek || []) { st.push(spil(st.at(-1), t)); san.push(t); } } catch { /* et ødelagt spil fortsætter fra det sidste gode træk */ }
  let vendt = !S.skak.hvid;
  M.innerHTML = `${BRIKKER}<div class="bred skak modspil"><section class="spil"><div id="braet"></div><div class="linje"><button id="hint">Hint</button><button id="fortryd">Fortryd</button><button class="sk" id="pile" aria-pressed="false" aria-label="Tegn pile">Pile</button><button id="vend" aria-label="Vend brættet">Vend</button></div></section>
  <section><p><a href="#skak">Skak</a></p><h1>Spil mod computeren</h1>
  <div class="faner" role="group" aria-label="Niveau">${Object.entries(NIVEAUER).map(([id, n]) => `<button data-niv="${id}">${n.navn}</button>`).join('')}</div><p class="mat" id="nivom"></p>
  <div class="teori" aria-live="polite"></div>
  <div class="gaet" aria-live="polite"></div>
  <ol class="traek"></ol><p class="nyt"><button data-ny="1">Nyt spil som hvid</button><button data-ny="0">Nyt spil som sort</button></p><p class="mat piletip">Højreklik og træk for at tegne en pil. Shift, Ctrl og Alt giver andre farver. Et almindeligt klik sletter dem.</p><label class="valg"><input type="checkbox" id="anim" ${S.skak.ro ? '' : 'checked'}> Animationer</label></section></div>`;

  const s = () => st.at(-1), farve = h => h ? 'Hvid' : 'Sort';
  const gemSpil = () => { S.skak.traek = slut(st) ? [] : san; gem(); };
  const sig = (lille, stor, tekst = '') => { $('.teori').innerHTML = `<small>${lille}</small><h3>${stor}</h3>${tekst && `<p>${tekst}</p>`}`; };
  // Hvilken åbning ligner det, og hvad kan den blive til?
  const visGaet = () => {
    const g = gaetAabning(st), b = $('.gaet'); b.hidden = !g.navn && !san.length; if (b.hidden) return;
    b.innerHTML = `<small>${g.navn ? g.ude ? 'Åbningen var' : 'Du spiller' : 'Åbning'}</small><b>${g.navn || (g.ude ? 'Jeres egen. Den står ikke i bøgerne' : 'For tidligt at sige')}</b>${g.maaske.length ? `<p>Kan blive til: ${g.maaske.join(', ')}</p>` : ''}${g.id ? `<a href="#a-${g.id}">Lær den træk for træk</a>` : ''}`;
  };
  const stil = straks => { tavle.liste = []; visPile($('.braet'), tavle, vendt); flyt($('.braet'), s(), vendt, { status: status(s()), visPil: false, straks }); };
  const vis = () => {
    stil(); visGaet(); $('.traek').innerHTML = traekliste(san, false); $('.traek').scrollTop = 1e6;
    const e = slut(st), min = s().hvid === S.skak.hvid, sidst = san.length ? `${farve(!s().hvid)}: ${medOrd(san.at(-1))}` : '';
    $('#hint').disabled = !!e || !min; $('#fortryd').disabled = san.length < (S.skak.hvid ? 1 : 2);
    if (e === 'mat') sig('Skakmat', min ? 'Computeren vandt' : 'Du vandt!', min ? 'Brug Fortryd for at gå tilbage og finde det sted, hvor det gik galt.' : S.skak.niv === 'svaer' ? 'Flot. Det var det sværeste niveau.' : 'Flot. Prøv et niveau højere næste gang.');
    else if (e) sig('Slut', 'Remis', SLUT[e]);
    else if (min) sig(sidst || 'Nyt spil', skak(s()) ? 'Du står i skak' : 'Din tur', san.length ? '' : 'Træk en brik, eller tryk først på brikken og så på feltet.');
    else sig(sidst || 'Nyt spil', 'Computeren tænker …');
  };
  const laeg = t => { st.push(spil(s(), t)); san = [...san, t]; gemSpil(); vis(); };
  const computer = async () => {
    if (!aaben() || slut(st) || s().hvid === S.skak.hvid || taenker) return; taenker = true; const spillet = san, start = Date.now();
    try {
      const t = await spoerg(s(), S.skak.niv, san, st.map(noegle)); await new Promise(r => setTimeout(r, Math.max(0, 500 - (Date.now() - start))));
      if (spillet !== san || !aaben()) return; taenker = false; laeg(t);
    } catch (e) { if (spillet === san && aaben()) { taenker = false; sig('Fejl', e.message, 'Genindlæs siden, så fortsætter spillet herfra.'); } }
  };
  const tegn = () => { $('#braet').innerHTML = braet(s(), vendt, 'Skakbræt'); tegnPile($('.braet'), tavle, () => vendt); stil(true); haand = flytSelv($('.braet'), { stilling: s, vendt: () => vendt, maa: () => !slut(st) && s().hvid === S.skak.hvid, paa: t => { afbryd(); laeg(skriv(s(), t)); computer(); } }); };
  const visNiv = () => { M.querySelectorAll('[data-niv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.niv === S.skak.niv)); $('#nivom').textContent = NIVEAUER[S.skak.niv].om; };

  M.querySelectorAll('[data-niv]').forEach(b => b.onclick = () => { S.skak.niv = b.dataset.niv; gem(); visNiv(); });
  M.querySelectorAll('[data-ny]').forEach(b => b.onclick = () => { afbryd(); taenker = false; S.skak.hvid = b.dataset.ny === '1'; vendt = !S.skak.hvid; st = [startstilling()]; san = []; gemSpil(); tegn(); opstil($('.braet')); vis(); setTimeout(computer, 700); });
  $('#pile').onclick = () => { tavle.tegner = !tavle.tegner; $('#pile').setAttribute('aria-pressed', tavle.tegner); $('.braet').classList.toggle('tegner', tavle.tegner); };
  $('#anim').onchange = e => { S.skak.ro = !e.target.checked; document.body.classList.toggle('rolig', S.skak.ro); gem(); };
  $('#vend').onclick = () => { vendt = !vendt; tegn(); };
  // Går tilbage til lige før brugerens sidste træk.
  $('#fortryd').onclick = () => { afbryd(); taenker = false; haand.ryd(); let n = san.length - 1; while (n > 0 && st[n].hvid !== S.skak.hvid) n--; st = st.slice(0, n + 1); san = san.slice(0, n); gemSpil(); vis(); computer(); };
  $('#hint').onclick = async () => {
    const spillet = san; haand.ryd(); $('#hint').disabled = true; sig('Hint', 'Ser på stillingen …');
    try { const t = await spoerg(s(), 'svaer', san, st.map(noegle)); if (spillet !== san || !aaben()) return; $('#hint').disabled = false; pil($('.braet'), spil(s(), t).sidste, vendt, '#1f9d57'); sig('Hint', medOrd(t), 'Hvorfor mon? Se, hvad trækket angriber, dækker eller gør plads til.'); } catch { vis(); }
  };
  tegn(); if (!san.length) opstil($('.braet')); visNiv(); vis(); setTimeout(computer, san.length ? 0 : 700);
}
