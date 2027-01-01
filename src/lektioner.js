// De indlæste kurser og lektioner, og hvor langt eleven er i dem.
import { KURSER, STIER } from './kurser.js';
import { laesKursus } from './laes-kursus.js';
import { S } from './fremgang.js';

export const alle = [], find = {}; // alle lektioner i rækkefølge, og lektion pr. id
export async function hentKurser() {
  await Promise.all(KURSER.map(async c => { const r = await fetch(`kurser/${c.fil}.txt`); if (!r.ok) throw r.status; c.kap = laesKursus(await r.text()); c.lekt = c.kap.flatMap(k => k.lektioner); c.lekt.forEach(l => { l.kursus = c; find[l.id] = l; }); }));
  alle.push(...KURSER.flatMap(c => c.lekt));
}
export const klaret = c => c.lekt.filter(l => S.l[l.id]).length;
export const kursus = id => KURSER.find(c => c.id === id);
export const sti = () => STIER.find(s => s.id === S.sti) || STIER[0];
export const naesteI = s => { for (const id of s.kurser) { const l = kursus(id).lekt.find(l => !S.l[l.id]); if (l) return l; } };
