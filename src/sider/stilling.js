// Tavlen med VM-stillingen i Formel 1. Henter fra det åbne API Jolpica og viser en gemt kopi, hvis det ikke lykkes.
import '../motor/f1-stilling.js';
import { esc } from '../ui.js';

const ADRESSE = 'https://api.jolpi.ca/ergast/f1/current/driverstandings.json';
const FARVER = [['Mercedes', '#27f4d2'], ['Red Bull', '#4d7cff'], ['McLaren', '#ff8000'], ['Ferrari', '#ff2a3c'], ['RB ', '#a9b8ff'], ['Alpine', '#ff87bc'], ['Haas', '#c9cdd1'], ['Audi', '#d0d3d6'], ['Williams', '#3f9bff'], ['Aston', '#2fa27f'], ['Cadillac', '#d9b45b']];
const liste = d => d?.MRData?.StandingsTable?.StandingsLists?.[0];
let hentet = null;
const hent = () => hentet ??= fetch(ADRESSE, { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : null).then(liste).catch(() => null);

const tegn = (s, live) => `<div class="tavle"><div class="tavletop"><h2>VM-stillingen ${esc(s.season)}</h2><span>Efter ${esc(s.round)}. løb</span></div>
  <div class="scroll"><table><thead><tr><th scope="col">Nr.</th><th scope="col">Kører</th><th scope="col" class="hold">Hold</th><th scope="col" class="n">Sejre</th><th scope="col" class="n">Point</th></tr></thead><tbody>${s.DriverStandings.slice(0, 10).map(k => {
    const hold = k.Constructors?.at(-1)?.name || '', farve = FARVER.find(f => hold.startsWith(f[0]))?.[1] || '#8b8b99';
    return `<tr><td>${esc(k.position ?? '-')}</td><td><i style="background:${farve}"></i><b>${esc(k.Driver.code || '')}</b><span>${esc(k.Driver.givenName)} ${esc(k.Driver.familyName)}</span></td><td class="hold">${esc(hold)}</td><td class="n">${esc(k.wins)}</td><td class="n"><b>${esc(k.points)}</b></td></tr>`; }).join('')}</tbody></table></div>
  <p class="mat">${live ? 'Hentet lige nu fra' : 'Gemt kopi fra'} det åbne API Jolpica. Lær at hente den selv i <a href="#l-py-tavle">Python</a> eller <a href="#l-cs-tavle">C#</a>.</p></div>`;

// Viser kopien med det samme og skifter til friske tal, når de er hentet. Før sæsonens første løb er der ingen.
export async function visStilling(el) {
  el.innerHTML = tegn(liste(self.F1_STILLING), false);
  const ny = await hent();
  if (ny?.DriverStandings?.length && el.isConnected) try { el.innerHTML = tegn(ny, true); } catch { /* behold kopien */ }
}
