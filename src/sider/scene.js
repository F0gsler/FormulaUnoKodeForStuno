// Tegner banen på forsiden: stiens kurser som dæk langs asfalten og en racerbil, der viser, hvor langt man er.
import { esc } from '../ui.js';
import { klaret, kursus } from '../lektioner.js';

// Farven på dækkets kant, som i Formel 1: blød, medium, hård, mellem og regn.
const DAEK = ['#ff3b4e', '#ffd23f', '#f4f4f6', '#3ddc84', '#4aa8ff'];
const ternet = (x, y, n, m, a) => { let d = ''; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) d += `M${x + i * a} ${y + j * a}h${a}v${a}h-${a}z`; return `<rect x="${x}" y="${y}" width="${n * a}" height="${m * a}" fill="#f4f4f6"/><path d="${d}" fill="#101015"/>`; };

// Skakbrikker på målstregen.
export function skakScene(w, h) {
  const b = ['hR', 'hN', 'hB', 'hQ', 'sK', 'sB', 'sN', 'sR'], m = Math.min(w / 8.6, h * .52), a = h * .085, y = h * .74;
  return `<defs><radialGradient id="lys"><stop stop-color="#8d93a8" stop-opacity=".55"/><stop offset="1" stop-color="#8d93a8" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="#1b1b23"/>
  ${[.12, .5, .88].map(x => `<ellipse cx="${w * x}" cy="${h * .3}" rx="${w * .28}" ry="${h * .6}" fill="url(#lys)"/>`).join('')}
  <rect y="${y}" width="${w}" height="${h - y}" fill="#3a3a45"/>${ternet(0, y, Math.ceil(w / a), 2, a)}<rect y="${y + 2 * a}" width="${w}" height="5" fill="#e8112d"/>`
    + b.map((t, i) => `<use href="#b${t}" x="${w / 2 + (i - 3.5) * m * 1.02 - m / 2}" y="${y + a - m * .93}" width="${m}" height="${m}"/>`).join('');
}

export function scene(w, h, s) {
  const n = s.kurser.length, skala = Math.max(.56, Math.min(1.1, w / 1000));
  const r = Math.min(38 * skala + 6, w / n * .3);
  const punkter = s.kurser.map((_, i) => ({ x: w * (.15 + .74 * (n > 1 ? i / (n - 1) : 0)), y: h * (i % 2 ? .66 : .34) }));

  // Første kurs, der ikke er klaret, bestemmer, hvor bilen er.
  let p = 0; for (const id of s.kurser) { const c = kursus(id), d = klaret(c) / c.lekt.length; p += d; if (d < 1) break; }
  const pos = Math.min(p, n) - .5, a = Math.max(0, Math.floor(pos)), b = Math.min(n - 1, a + 1), f = Math.max(-.5, pos) - a;
  const fra = punkter[a], til = punkter[b];
  const paaDaek = pos >= 0 && (Math.abs(f) < .3 || f > .7);
  // Navnene står over de øverste dæk og under de nederste. Bilen holder på den anden side.
  const naer = f > .5 ? b : a;
  const trangt = punkter[0].x < r + 100 * skala; // ingen plads foran målstregen på en smal skærm
  const sx = pos < 0 ? punkter[0].x - (trangt ? 0 : r + 46 * skala) : fra.x + (til.x - fra.x) * f;
  const sy = pos < 0 ? punkter[0].y + (trangt ? r + 30 * skala : 0) : fra.y + (til.y - fra.y) * f + (paaDaek ? (r + 30 * skala) * (naer % 2 ? -1 : 1) : 0);
  const vinkel = pos < 0 || paaDaek ? 0 : Math.atan2(til.y - fra.y, til.x - fra.x) * 180 / Math.PI || 0;

  const rute = `M-40 ${punkter[0].y}H${punkter[0].x}` + punkter.slice(1).map((q, i) => { const o = punkter[i], m = (o.x + q.x) / 2; return `C${m} ${o.y} ${m} ${q.y} ${q.x} ${q.y}`; }).join('') + `H${w + 40}`;
  const bane = (farve, bredde, ekstra = '') => `<path d="${rute}" fill="none" stroke="${farve}" stroke-width="${bredde * skala}" ${ekstra}/>`;

  const daek = (id, i) => {
    const c = kursus(id), del = klaret(c) / c.lekt.length, { x, y } = punkter[i], farve = DAEK[i % DAEK.length], bue = r * .8, omk = 2 * Math.PI * bue;
    return `<a href="#k-${id}" aria-label="${esc(c.navn)}, ${klaret(c)} af ${c.lekt.length} klaret"><circle cx="${x}" cy="${y}" r="${r + 6}" fill="#0c0c11" stroke="#4b4b58" stroke-width="2"/>
    <circle cx="${x}" cy="${y}" r="${bue}" fill="none" stroke="${farve}" stroke-opacity=".28" stroke-width="${r * .13}"/>
    ${del ? `<circle cx="${x}" cy="${y}" r="${bue}" fill="none" stroke="${farve}" stroke-width="${r * .13}" stroke-dasharray="${omk * del} ${omk}" transform="rotate(-90 ${x} ${y})"/>` : ''}
    <circle cx="${x}" cy="${y}" r="${r * .56}" fill="url(#faelg)" stroke="#0c0c11" stroke-width="2"/>
    ${del === 1 ? `<path d="M${x - r * .27} ${y}l${r * .2} ${r * .21} ${r * .36}-${r * .41}" fill="none" stroke="#0c0c11" stroke-width="${Math.max(3.5, r * .13)}"/>`
      : Array.from({ length: 5 }, (_, k) => `<path d="M${x} ${y}V${y - r * .52}" stroke="#2a2a34" stroke-width="${r * .1}" transform="rotate(${k * 72} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * .15}" fill="#0c0c11"/>`}
    <text x="${x}" y="${i % 2 ? y + r + 27 : y - r - 16}">${esc(c.kort)}</text></a>`;
  };

  return `<defs><radialGradient id="faelg" cx=".35" cy=".3" r=".9"><stop stop-color="#e9e9ee"/><stop offset="1" stop-color="#7d7d8b"/></radialGradient>
  <pattern id="graes" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="120" height="120" fill="#1d2a26"/><rect width="60" height="120" fill="#20302a"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="url(#graes)"/>
  ${bane('#f4f4f6', 62)}${bane('#e8112d', 62, `stroke-dasharray="${18 * skala} ${18 * skala}"`)}${bane('#3a3a45', 50)}${bane('#8b8b99', 2, `stroke-dasharray="${14 * skala} ${16 * skala}"`)}
  ${ternet(Math.max(4, punkter[0].x - r - 22 * skala), punkter[0].y - 25 * skala, 2, 8, 6.25 * skala)}
  ${s.kurser.map(daek).join('')}
  <g transform="translate(${sx} ${sy}) rotate(${vinkel}) scale(${skala * 1.15})" pointer-events="none" stroke="#0c0c11" stroke-width="1.2" stroke-linejoin="round">
  <g fill="#16161d" stroke="#5a5a68"><rect x="-33" y="-18" width="18" height="9" rx="2.5"/><rect x="-33" y="9" width="18" height="9" rx="2.5"/><rect x="15" y="-17" width="15" height="8" rx="2.5"/><rect x="15" y="9" width="15" height="8" rx="2.5"/></g>
  <path d="M-24-10V10M22-10V10" stroke="#c9c9d2" stroke-width="2"/><path d="M-43-13h8v26h-8z" fill="#f4f4f6"/><path d="M-37-4L-20-9H-4L8-5 36-2.500V2.500L8 5-4 9H-20L-37 4Z" fill="#e8112d"/><path d="M35-15h6q3 15 0 30h-6Z" fill="#f4f4f6"/><path d="M-30-1.500H-8V1.500H-30Z" fill="#fff" stroke="none"/><ellipse cx="2" rx="7" ry="4" fill="#0c0c11"/><circle cx="1" r="3.2" fill="#ffd23f" stroke="none"/></g>`;
}
