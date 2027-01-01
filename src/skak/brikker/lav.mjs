// Laver billederne af skakbrikkerne: node src/skak/brikker/lav.mjs [brikker, fx KN] [størrelse]
// Hver brik er en figur i 3D beskrevet med afstande (SDF). Den bliver belyst som i et fotostudie og gemt som PNG.
// Billederne ligger færdige i mappen, så det her skal kun køres, hvis brikkerne skal se anderledes ud.
import { deflateSync } from 'zlib';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';

const HVILKE = process.argv[2] || 'PNBRQK', STR = +process.argv[3] || 256, SS = 3;
const { min, max, abs, sqrt, hypot, sin, cos, atan2, round, PI } = Math, kl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const bland = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }; // blød samling

// Dele, der er drejet om midten: r er afstanden til aksen, y er højden.
const skive = (r, y, h, R, t) => { const a = r - R + t, b = abs(y - h) - 0.15; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - t; };
const krop = (r, y, y0, r0, y1, r1, p = 2.3) => { const t = kl((y - y0) / (y1 - y0)), f = r1 + (r0 - r1) * (1 - t) ** p; return max((r - f) * .72, y0 - y, y - y1); };
const fod = (r, y, R) => bland(skive(r, y, 1.9, R, 1.9), skive(r, y, 4.6, R - 2, 1.4), 1.2);
const kugle = (x, y, z, h, R) => hypot(x, y - h, z) - R;
const kasse = (x, y, z, a, b, c, t) => { const u = abs(x) - a + t, v = abs(y) - b + t, w = abs(z) - c + t; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - t; };
const om = (x, z, n, forskyd = 0) => { const d = 2 * PI / n, a = atan2(z, x) + forskyd, b = a - d * round(a / d), r = hypot(x, z); return [r * cos(b), r * sin(b)]; };

// Hestehovedets omrids, set fra siden (x mod højre, y opad).
const OMRIDS = (() => {
  const P = [], til = (...k) => { const [x0, y0] = P.at(-1); for (let i = 1; i <= 7; i++) { const t = i / 7, u = 1 - t; P.push([u ** 3 * x0 + 3 * u * u * t * k[0] + 3 * u * t * t * k[2] + t ** 3 * k[4], u ** 3 * y0 + 3 * u * u * t * k[1] + 3 * u * t * t * k[3] + t ** 3 * k[5]]); } };
  P.push([-7.5, 5]); til(-7.5, 11, -1.5, 13, .2, 18.6); til(-2, 16.6, -5.2, 17, -6.6, 15.2); til(-7.6, 13.4, -10.2, 13, -11.4, 15); til(-12.6, 17.2, -11.2, 19, -9.6, 21.2); til(-8.2, 23.4, -7.8, 26.6, -6, 28.8); til(-4.8, 30.2, -3.4, 31, -2.2, 31.4);
  P.push([-2.4, 35.6]); til(-.8, 34.6, .8, 33.4, 1.6, 32.4); til(8.6, 31, 12.4, 23.4, 11, 14.6); til(10.4, 10.4, 9.4, 8, 9.2, 5); return P;
})();
const flade = (x, y) => { let d = 1e9, ind = false; for (let i = 0, j = OMRIDS.length - 1; i < OMRIDS.length; j = i++) { const [ax, ay] = OMRIDS[i], [bx, by] = OMRIDS[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = kl((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)); d = min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2); if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ind = !ind; } return ind ? -sqrt(d) : sqrt(d); };

// Hver figur giver [afstand, afstand til pynten, afstand til mørke detaljer].
const FIGUR = {
  P: (x, y, z) => { const r = hypot(x, z); return [min(bland(fod(r, y, 11.2), krop(r, y, 4, 8, 20, 3.3), 1.5), bland(kugle(x, y, z, 25.4, 6.2), krop(r, y, 18, 4, 22, 3.4), 1)), skive(r, y, 19.4, 6.2, 1.15), 99]; },
  R: (x, y, z) => {
    const r = hypot(x, z), [u, v] = om(x, z, 6, PI / 6); let t = skive(r, y, 27.2, 9.6, .6); t = max(r - 9.5, abs(y - 27.4) - 4.6); t = max(t, -max(r - 6.3, 28.2 - y)); t = max(t, -max(abs(v) - 1.75, 28.6 - y, 3 - u));
    return [min(bland(fod(r, y, 12.6), krop(r, y, 4, 9.6, 23, 6.6), 1.5), bland(t, krop(r, y, 18, 6.8, 23.6, 6.8), 2) + .02), skive(r, y, 22.2, 9.5, 1.1), 99];
  },
  B: (x, y, z) => {
    const r = hypot(x, z), e = hypot(r / 5.9, (y - 30.4) / 8), hat = (e - 1) * 5.2; const spids = bland(hat, kugle(x, y, z, 37, 2), 2.2);
    const snit = max(abs((x - 1.6) * .8 + (y - 32) * -.6) - .62, -.4 - x); return [min(bland(fod(r, y, 12), krop(r, y, 4, 8.6, 23, 3.5), 1.5), max(spids, -snit), kugle(x, y, z, 39, 1.9)), min(skive(r, y, 21.8, 6.9, 1.1), skive(r, y, 24, 4.8, .8)), 99];
  },
  Q: (x, y, z) => {
    const r = hypot(x, z), t = kl((y - 28) / 8.4), k0 = 4.3 + 4.5 * t ** 1.5, [u, v] = om(x, z, 8, PI / 8); let k = max((r - k0) * .8, 27.5 - y, y - 36.4); k = max(k, -(hypot(r, (y - 38.5) * 1.1) - 6)); k = max(k, -(hypot(u - 8.6, y - 37.1, v) - 2.35));
    const [a, b] = om(x, z, 8); return [min(bland(fod(r, y, 13), krop(r, y, 4, 9.4, 27, 4.1), 1.5), k, bland(kugle(x, y, z, 35, 4.6), kugle(x, y, z, 39.4, 1.9), 1.2)), min(skive(r, y, 25.8, 7.5, 1.15), skive(r, y, 28.1, 5.3, .8), hypot(a - 8.5, y - 36.6, b) - 1), 99];
  },
  K: (x, y, z) => {
    const r = hypot(x, z), t = kl((y - 29) / 6.6), k0 = 4.7 + 3.1 * t ** 1.3, k = bland(max((r - k0) * .8, 28.5 - y, y - 35.6), (hypot(r / 7.4, (y - 35.3) / 2.6) - 1) * 2.4, .8);
    const kors = min(kasse(x, y - 40, z, 1.05, 3.1, 1.05, .45), kasse(x, y - 40.5, z, 2.7, 1.05, 1.05, .45)); return [min(bland(fod(r, y, 13.3), krop(r, y, 4, 9.8, 28, 4.6), 1.5), k), min(skive(r, y, 26.8, 7.9, 1.2), skive(r, y, 29.1, 5.7, .8), kors), 99];
  },
  N: (x, y, z) => {
    const r = hypot(x, z), base = bland(fod(r, y, 12.4), skive(r, y, 6.6, 9.9, 1), 1), v = -.42, a = x * cos(v) - z * sin(v), c = x * sin(v) + z * cos(v);
    if (hypot(a, (y - 20) * .9, c) > 24) return [min(base, hypot(a, (y - 20) * .9, c) - 20), skive(r, y, 7.9, 9.4, .85), 99];
    const d = flade(a, y), T = 6.4 - 1.9 * kl((y - 10) / 20) - 1.5 * kl((-a - 3) / 8), R = 2.7, q = d + R, w = abs(c) - T + R; let h = min(max(q, w), 0) + hypot(max(q, 0), max(w, 0)) - R;
    const kind = (hypot((a + .5) / 5.2, (y - 23.5) / 5, c / 5.6) - 1) * 4.6; h = bland(h, kind, 1.6);
    const man = kl((a - 2.2 - (30 - y) * .06) / 1.5) * kl((y - 9) / 3) * kl((-d + .3) / .8); h += man * (.28 + .3 * sin(y * 2.1 + a * 1.1)); // man
    h = max(h, -max(abs((y - 16.6) - (a + 11) * .22) - .28, a + 6.6)); // mund
    return [min(base, h * .85), skive(r, y, 7.9, 9.4, .85), min(hypot(a + 3.9, y - 26.6, abs(c) - 4.5) - 1.15, hypot(a + 10, y - 18.2, abs(c) - 2.9) - .8)];
  },
};

const V = (x, y, z) => { const l = hypot(x, y, z); return [x / l, y / l, z / l]; }, prik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const HAELD = .4, D = [0, -sin(HAELD), -cos(HAELD)], OP = [0, cos(HAELD), -sin(HAELD)], LYS = V(-.55, .8, .62), trin = (a, b, x) => { const t = kl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Studiet, der spejler sig i lakken: stor lampe øverst til venstre, smal lampe til højre og svagt gulv.
const studie = r => { const op = .5 + .5 * r[1]; let l = .1 + .34 * op; const a = atan2(r[0], r[2]), e = r[1]; l += 3.4 * trin(-1.35, -1.1, a) * trin(-.25, -.5, a) * trin(.1, .3, e) * trin(.93, .8, e); l += 2.1 * trin(1.05, 1.2, a) * trin(1.75, 1.6, a) * trin(-.35, -.1, e) * trin(.85, .7, e); return l; };
const MAT = { h: { farve: [.74, .63, .46], f0: .05, lak: .8, pynt: [.95, .55, .13] }, s: { farve: [.014, .015, .02], f0: .06, lak: .95, pynt: [.86, .03, .055] } };

function tegn(type) {
  const F = FIGUR[type], n = STR * SS, kort = p => { const d = F(...p); return min(d[0], d[1], d[2]); }, ud = { h: Buffer.alloc(STR * STR * 4), s: Buffer.alloc(STR * STR * 4) }, sum = { h: new Float32Array(STR * STR * 4), s: new Float32Array(STR * STR * 4) };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = ((i + .5) / n - .5) * 47, v = 41 - (j + .5) / n * 47, o = [u, v * OP[1] - 60 * D[1], v * OP[2] - 60 * D[2]]; if (abs(u) > 14.5) continue;
    let t = 30, d = 1, p; for (let k = 0; k < 110 && t < 95; k++) { p = [o[0], o[1] + D[1] * t, o[2] + D[2] * t]; d = kort(p); if (d < .012) break; t += d * .9; }
    if (d > .05 || p[1] < -.05) continue;
    const e = .035, N = V(kort([p[0] + e, p[1], p[2]]) - kort([p[0] - e, p[1], p[2]]), kort([p[0], p[1] + e, p[2]]) - kort([p[0], p[1] - e, p[2]]), kort([p[0], p[1], p[2] + e]) - kort([p[0], p[1], p[2] - e]));
    let ao = 0, w = 1; for (const h of [.5, 1.2, 2.4, 4.2]) { const q = [p[0] + N[0] * h, p[1] + N[1] * h, p[2] + N[2] * h]; ao += w * (h - min(kort(q), q[1] + .3)) / h; w *= .72; } ao = kl(1 - .36 * ao);
    let sk = 1; for (let s = .5; s < 26 && sk > .02;) { const h = kort([p[0] + LYS[0] * s, p[1] + LYS[1] * s, p[2] + LYS[2] * s]); sk = min(sk, 7 * h / s); s += kl(h, .25, 2); } sk = kl(sk);
    const [a, b, c] = F(...p), nv = kl(-prik(N, D)), k = 2 * prik(N, D), R = [D[0] - k * N[0], D[1] - k * N[1], D[2] - k * N[2]], spejl = studie(R), dif = kl(prik(N, LYS)) * sk, him = (.26 + .26 * N[1]) * ao, halv = V(LYS[0] - D[0], LYS[1] - D[1], LYS[2] - D[2]), blank = kl(prik(N, halv)) ** 160 * sk;
    const x = (i / SS | 0) + (j / SS | 0) * STR;
    for (const f of 'hs') {
      const M = MAT[f], F0 = (1 - nv) ** 5; let rgb;
      if (c < .02) rgb = f === 'h' ? [.05, .035, .025] : [.75, .04, .06];
      else if (b <= a) rgb = M.pynt.map(m => (m + (1 - m) * F0) * (spejl * (.45 + .55 * ao) * .85 + .12 * him) + m * .55 * dif + 1.6 * blank);
      else rgb = M.farve.map((m, q) => m * (.92 * dif * [1, .97, .92][q] + him * [.95, 1, 1.1][q]) + (M.f0 + (1 - M.f0) * F0) * spejl * M.lak * (.3 + .7 * ao) + (f === 's' ? .5 : .8) * blank);
      for (let q = 0; q < 3; q++) sum[f][x * 4 + q] += rgb[q]; sum[f][x * 4 + 3]++;
    }
  }
  const tone = c => { c *= 1.02; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return round(255 * kl(c) ** (1 / 2.2)); };
  for (const f of 'hs') for (let i = 0; i < STR * STR; i++) { const a = sum[f][i * 4 + 3]; if (a) { for (let q = 0; q < 3; q++) ud[f][i * 4 + q] = tone(sum[f][i * 4 + q] / a); ud[f][i * 4 + 3] = round(255 * a / SS / SS); } }
  return ud;
}
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function png(b, n) {
  const del = (navn, d) => { const k = Buffer.concat([Buffer.from(navn), d]), r = Buffer.alloc(k.length + 8); r.writeUInt32BE(d.length, 0); k.copy(r, 4); let c = ~0; for (const x of k) c = crcT[(c ^ x) & 255] ^ c >>> 8; r.writeUInt32BE(~c >>> 0, k.length + 4); return r; };
  const h = Buffer.alloc(13); h.writeUInt32BE(n, 0); h.writeUInt32BE(n, 4); h.set([8, 6, 0, 0, 0], 8); const raa = Buffer.alloc(n * (n * 4 + 1));
  for (let y = 0; y < n; y++) { raa[y * (n * 4 + 1)] = 1; for (let x = 0; x < n * 4; x++) raa[y * (n * 4 + 1) + 1 + x] = b[y * n * 4 + x] - (x > 3 ? b[y * n * 4 + x - 4] : 0); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), del('IHDR', h), del('IDAT', deflateSync(raa, { level: 9 })), del('IEND', Buffer.alloc(0))]);
}
for (const t of HVILKE) { const b = tegn(t); for (const f of 'hs') writeFileSync(fileURLToPath(new URL(`${f}${t}.png`, import.meta.url)), png(b[f], STR)); }
