// Tegner brættet og flytter brikkerne på det. Felterne og pilene er tegninger, og brikkerne er billeder i 3D (se brikker/lav.mjs),
// der glider, løftes, slås af brættet og væltes med browserens egne animationer.
const BILLEDE = (type, hvid) => new URL(`brikker/${hvid ? 'h' : 's'}${type}.png`, import.meta.url).href;
// Brikkerne som symboler til ikoner og til billedet på skaksiden: <use href="#bhN"> er en hvid springer.
export const BRIKKER = `<svg class="defs" aria-hidden="true">${[...'hs'].flatMap(f => [...'PNBRQK'].map(t => `<symbol id="b${f}${t}" viewBox="0 0 45 45"><image href="${BILLEDE(t, f === 'h')}" width="45" height="45"/></symbol>`)).join('')}</svg>`;

// Feltets plads på skærmen. Når brættet er vendt, står sort nederst.
export const feltXY = (i, vendt) => { const j = vendt ? 63 - i : i; return [j % 8 * 45, (j >> 3) * 45]; };
export const plads = (i, vendt) => { const [x, y] = feltXY(i, vendt); return `translate(${x / .45}%, ${y / .45}%)`; };
const raekke = (i, vendt) => (vendt ? 63 - i : i) >> 3; // brikker tættere på står foran
// Bevægelserne er sidens eget valg (S.skak.ro), fordi de er en del af spillet. De slås fra på siden Spil mod computeren.
const rolig = () => document.body.classList.contains('rolig');

const brik = (p, i, vendt) => `<div class="brik" data-nr="${p.nr}" data-felt="${i}" style="transform:${plads(i, vendt)};z-index:${raekke(i, vendt)}"><i class="skygge"></i><i class="figur"><img src="${BILLEDE(p.type, p.hvid)}" alt="" draggable="false"></i></div>`;
export function braet(s, vendt, navn) {
  let d = ''; for (let i = 0; i < 64; i++) if ((i + (i >> 3)) % 2) d += `M${i % 8 * 45} ${(i >> 3) * 45}h45v45h-45z`;
  let ud = '<rect width="360" height="360" fill="#e9e6de"/><path fill="#7f8496" d="' + d + '"/>';
  for (let i = 0; i < 8; i++) ud += `<text x="${i * 45 + 42.5}" y="357.5" text-anchor="end" fill="${i % 2 ? '#7f8496' : '#f6f5f1'}">${'abcdefgh'[vendt ? 7 - i : i]}</text><text x="2" y="${i * 45 + 10}" fill="${i % 2 ? '#f6f5f1' : '#6a6f80'}">${vendt ? i + 1 : 8 - i}</text>`;
  return `<div class="braet" role="img" aria-label="${navn}"><svg class="felter" viewBox="0 0 360 360" aria-hidden="true">${ud}<g class="mark"></g></svg><div class="brikker">${s.b.map((p, i) => p ? brik(p, i, vendt) : '').join('')}</div><svg class="over" viewBox="0 0 360 360" aria-hidden="true"><g class="pil"></g><g class="prik"></g><g class="egne"></g></svg></div>`;
}

// Pil fra felt til felt. En springers pil går i vinkel, som brikken gør.
export function pilForm(fra, til, vendt, farve, gennem = .8) {
  const A = feltXY(fra, vendt).map(n => n + 22.5), B = feltXY(til, vendt).map(n => n + 22.5), dx = B[0] - A[0], dy = B[1] - A[1], spring = Math.min(Math.abs(dx), Math.abs(dy)) === 45 && Math.max(Math.abs(dx), Math.abs(dy)) === 90;
  const K = spring ? Math.abs(dx) > Math.abs(dy) ? [B[0], A[1]] : [A[0], B[1]] : A, l = Math.hypot(B[0] - K[0], B[1] - K[1]), x = (B[0] - K[0]) / l, y = (B[1] - K[1]) / l;
  const h = [B[0] - x * 15, B[1] - y * 15], s = [K, A][spring ? 1 : 0], m = spring ? [Math.sign(K[0] - A[0]), Math.sign(K[1] - A[1])] : [x, y], st = [s[0] + m[0] * 13, s[1] + m[1] * 13];
  return `<g opacity="${gennem}"><path d="M${st}${spring ? 'L' + K : ''}L${h}" fill="none" stroke="${farve}" stroke-width="8" stroke-linejoin="round"/><path d="M${B[0] - x * 2} ${B[1] - y * 2}L${h[0] - y * 11 - x * 3} ${h[1] + x * 11 - y * 3}L${h[0] + y * 11 - x * 3} ${h[1] - x * 11 - y * 3}Z" fill="${farve}"/></g>`;
}
export const pil = (rod, traek, vendt, farve = '#e8112d') => { rod.querySelector('.pil').innerHTML = traek ? pilForm(traek[0], traek[1], vendt, farve, .75) : ''; };

const GLID = 'cubic-bezier(.3,.05,.15,1)';
const spark = (rod, i, vendt, farver) => { // gnister, hvor en brik bliver slået
  const [x, y] = feltXY(i, vendt), b = document.createElement('div'); b.className = 'gnister'; b.style.cssText = `left:${(x + 22.5) / 3.6}%;top:${(y + 26) / 3.6}%`; rod.append(b);
  const w = rod.clientWidth / 8; for (let k = 0; k < 16; k++) { const g = document.createElement('i'), v = Math.random() * 6.3, l = w * (.45 + Math.random() * .9), t = 380 + Math.random() * 320; g.style.background = farver[k % farver.length]; b.append(g);
    g.animate([{ transform: `rotate(${v}rad) translateX(${w * .12}px) scaleX(1.6)`, opacity: 1 }, { transform: `rotate(${v}rad) translateX(${l}px) scaleX(.2)`, opacity: 0 }], { duration: t, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' }); }
  setTimeout(() => b.remove(), 800);
};
// Flytter brikkerne, så de passer til stillingen. valg: pil (vis trækket med en pil), status ('skak', 'mat' eller ''), straks (uden bevægelse)
export function flyt(rod, s, vendt, { visPil = true, status = '', straks = false } = {}) {
  const hvor = {}, lag = rod.querySelector('.brikker'), w = rod.clientWidth / 8, stille = straks || rolig() || !w; s.b.forEach((p, i) => { if (p) hvor[p.nr] = [i, p]; });
  const [fraF, tilF] = s.sidste || []; let ankomst = 0, retning = [0, 0]; const slaaede = [];
  for (const el of lag.children) {
    const h = hvor[el.dataset.nr], foer = el.dataset.felt === '' ? null : +el.dataset.felt; if (h) delete hvor[el.dataset.nr];
    const figur = el.querySelector('.figur'), skygge = el.querySelector('.skygge');
    if (!h) { if (foer !== null) { el.dataset.felt = ''; slaaede.push([el, foer]); } continue; }
    const [i, p] = h, maal = plads(i, vendt), nyt = BILLEDE(p.type, p.hvid), img = el.querySelector('img');
    if (foer === i) { // Står, hvor den skal. Er den sluppet et forkert sted, fjedrer den hjem.
      if (el.style.transform !== maal) { const nu = getComputedStyle(el).transform; el.style.transform = maal; if (!stille) el.animate([{ transform: nu }, { transform: maal }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' }); }
      if (img.src !== nyt) img.src = nyt; continue;
    }
    const nu = getComputedStyle(el).transform, trukket = el.classList.contains('sat'); el.getAnimations({ subtree: true }).forEach(a => a.cancel()); el.classList.remove('vaek', 'sat', 'faldet'); el.dataset.felt = i; el.style.transform = maal; el.style.zIndex = raekke(i, vendt);
    if (stille) { img.src = nyt; continue; }
    if (foer === null) { img.src = nyt; figur.animate([{ transform: 'translateY(-60%) scale(1.15)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' }); continue; } // en slået brik kommer tilbage
    const [x0, y0] = feltXY(foer, vendt), [x1, y1] = feltXY(i, vendt), afstand = Math.hypot(x1 - x0, y1 - y0) / 45, hest = p.type === 'N', taarn = tilF !== i && p.type === 'R';
    const tid = trukket ? 170 : Math.min(620, 270 + 62 * afstand) * (hest ? 1.12 : 1), vent = taarn ? 190 : 0, hop = trukket ? 12 : hest ? 62 : taarn ? 34 : 11 + 2 * afstand, laen = trukket ? 0 : Math.max(-9, Math.min(9, (x1 - x0) / 45 * 3));
    el.style.zIndex = 20; setTimeout(() => { if (+el.dataset.felt === i) el.style.zIndex = raekke(i, vendt); }, tid + vent + 150);
    el.animate([{ transform: nu }, { transform: maal }], { duration: tid, delay: vent, easing: GLID, fill: 'backwards' });
    figur.animate([{ transform: trukket ? `translateY(-${hop}%) scale(1.1)` : 'none' }, ...(trukket ? [] : [{ transform: `translateY(-${hop}%) scale(1.09) rotate(${laen}deg)`, offset: .38 }]), { transform: 'scale(1.06,.93)', offset: .86, easing: 'ease-out' }, { transform: 'none' }], { duration: tid + 130, delay: vent, easing: 'ease-in-out', fill: 'backwards' });
    skygge.animate([{ transform: trukket ? `translate(${hop * .5}%,${hop * .3}%) scale(1.25)` : 'none', opacity: trukket ? .5 : 1 }, ...(trukket ? [] : [{ transform: `translate(${hop * .5}%,${hop * .3}%) scale(1.3)`, opacity: .45, offset: .4 }]), { transform: 'none', opacity: 1, offset: .86 }, { transform: 'none', opacity: 1 }], { duration: tid + 130, delay: vent, easing: 'ease-in-out', fill: 'backwards' });
    if (img.src !== nyt) { setTimeout(() => { img.src = nyt; if (el.isConnected) figur.animate([{ filter: 'brightness(4) drop-shadow(0 0 12px #ffd23f)', transform: 'scale(1.35)' }, { filter: 'none', transform: 'none' }], { duration: 520, easing: 'ease-out' }); }, tid * .8); }
    if (i === tilF) { ankomst = tid; retning = [Math.sign(x1 - x0), Math.sign(y1 - y0)]; }
  }
  for (const nr in hvor) lag.insertAdjacentHTML('beforeend', brik(hvor[nr][1], hvor[nr][0], vendt)); // kun hvis brættet er et helt andet
  for (const [el, i] of slaaede) { // Slået: brikken bliver ramt, snurrer væk og forsvinder.
    el.classList.remove('faldet'); if (stille) { el.classList.add('vaek'); continue; } const figur = el.querySelector('.figur'), [rx, ry] = retning, vent = Math.max(0, ankomst * .62);
    figur.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${rx * 45 + 12}%,${ry * 30 - 45}%) rotate(${(rx || 1) * 130}deg) scale(1)`, opacity: 1, offset: .5 }, { transform: `translate(${rx * 95 + 20}%,${ry * 70 + 5}%) rotate(${(rx || 1) * 260}deg) scale(.5)`, opacity: 0 }], { duration: 560, delay: vent, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' });
    el.querySelector('.skygge').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: vent, fill: 'both' });
    setTimeout(() => { if (rod.isConnected && el.dataset.felt === '') { spark(rod, i, vendt, ['#ffd23f', '#ff7a1a', '#e8112d', '#fff']); } }, vent); setTimeout(() => { if (el.dataset.felt === '') el.classList.add('vaek'); el.getAnimations({ subtree: true }).forEach(a => a.playState === 'finished' && el.dataset.felt === '' && a.cancel()); }, vent + 580);
  }
  // Felterne i det seneste træk og et lysspor efter brikken.
  const mark = rod.querySelector('.mark'), k = s.sidste?.map(i => feltXY(i, vendt)), noegle = (s.sidste || []).join() + vendt;
  if (mark.dataset.n !== noegle) {
    mark.dataset.n = noegle; mark.innerHTML = k ? k.map(([x, y]) => `<rect x="${x}" y="${y}" width="45" height="45" fill="#ffd23f" opacity=".55"/>`).join('') + (stille || !ankomst ? '' : `<line class="spor" x1="${k[0][0] + 22.5}" y1="${k[0][1] + 28}" x2="${k[1][0] + 22.5}" y2="${k[1][1] + 28}" pathLength="1"/>`) : '';
    if (!stille) mark.querySelectorAll('rect').forEach(r => r.animate([{ opacity: 0 }, { opacity: .55 }], { duration: 250 }));
  }
  pil(rod, visPil ? s.sidste : null, vendt);
  // Skak og mat: kongen lyser rødt og ryster, eller vælter.
  lag.querySelectorAll('.truet').forEach(e => e.classList.remove('truet')); lag.querySelectorAll('.faldet').forEach(e => e.classList.remove('faldet'));
  if (status) { const i = s.b.findIndex(p => p && p.type === 'K' && p.hvid === s.hvid), el = lag.querySelector(`[data-felt="${i}"]`), saet = () => { if (el.isConnected && +el.dataset.felt === i) el.classList.add(status === 'mat' ? 'faldet' : 'truet'); }; if (stille || !ankomst) saet(); else { clearTimeout(rod.skakUr); rod.skakUr = setTimeout(saet, ankomst * .85); } } else clearTimeout(rod.skakUr);
}
// Brikkerne falder på plads, række for række.
export function opstil(rod) {
  if (rolig()) return;
  for (const el of rod.querySelectorAll('.brik')) { const i = +el.dataset.felt, vent = (i % 8) * 32 + (i >> 3 === 0 || i >> 3 === 7 ? 0 : 130); el.querySelector('.figur').animate([{ transform: 'translateY(-130%)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .62, easing: 'ease-out' }, { transform: 'scale(1.07,.9)', offset: .75 }, { transform: 'none' }], { duration: 460, delay: vent, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'backwards' }); el.querySelector('.skygge').animate([{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: vent, fill: 'backwards' }); }
}
