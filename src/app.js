// Starter Kode GP og vælger siden ud fra adressens #.
import { S, forbindSky, hentFil, indlaes } from './fremgang.js';
import { find, hentKurser, kursus } from './lektioner.js';
import { lukEditor } from './editor.js';
import { stat } from './tal.js';
import { $, M } from './ui.js';
import { visKursus } from './sider/kursus.js';
import { visLeg } from './sider/legeplads.js';
import { visLektion } from './sider/lektion.js';
import { visProfil } from './sider/profil.js';
import { visRepeter } from './sider/repeter.js';
import { aabning, stopSkak, visAabning, visSkak } from './sider/skak.js';
import { stopSpil, visSpil } from './sider/skakspil.js';
import { stopScene, visSti } from './sider/sti.js';

function vis() {
  const h = location.hash.slice(1) || 'sti'; document.body.classList.remove('arbejd'); lukEditor(); stopScene(); stopSkak(); stopSpil();
  let navn = '';
  if (h.startsWith('l-') && find[h.slice(2)]) visLektion(find[h.slice(2)]);
  else if (h.startsWith('k-') && kursus(h.slice(2))) visKursus(kursus(h.slice(2)));
  else if (h.startsWith('a-') && aabning(h.slice(2))) { navn = 'skak'; visAabning(aabning(h.slice(2))); }
  else if (h === 'spil') { navn = 'skak'; visSpil(); }
  else { navn = { repeter: 1, leg: 1, skak: 1, profil: 1 }[h] ? h : 'sti'; ({ sti: visSti, repeter: visRepeter, leg: visLeg, skak: visSkak, profil: visProfil })[navn](); }
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + (navn || 'sti') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
async function start(d) {
  indlaes(d?.S);
  await hentFil().catch(() => {});
  try {
    await hentKurser();
  } catch { M.innerHTML = '<div class="bred"><h1>Kurserne kunne ikke hentes</h1><p>Tjek din forbindelse, og genindlæs siden.</p></div>'; return; }
  document.body.classList.toggle('rolig', S.skak.ro === true);
  stat(); vis();
  addEventListener('hashchange', () => { vis(); scrollTo(0, 0); });
  forbindSky(() => { stat(); if (!$('.rum') && !$('.skak')) vis(); }).catch(() => {});
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
