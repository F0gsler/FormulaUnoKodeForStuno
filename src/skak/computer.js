// Baggrundstråd, så brættet ikke fryser, mens computeren tænker.
import { skriv } from './regler.js';
import { NIVEAUER, bogtraek, findTraek } from './taenk.js';

onmessage = ({ data: { id, s, niv, spillet, set } }) => {
  const bog = bogtraek(s, spillet);
  postMessage({ id, san: bog ?? skriv(s, findTraek(s, { ...NIVEAUER[niv], set }).traek) });
};
